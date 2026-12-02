// The GPU side of colour mapping (darktable's src/iop/colormapping.c,
// release-5.6.1; GPL-3.0-or-later; Copyright (C) 2013-2026 darktable
// developers).
//
// The inline maps each pixel: L* through the target's cumulative histogram and
// the source's inverse one (two texel fetches, as half floats (k + 1) / 2048,
// 0 meaning missing), a* and b* through the clusters. Core's bilateral grid
// pass (api.develop.passes.bilateralGrid) smooths D, the lightness shift
// equalization makes, through darktable's grid (σs 50 pixels of the full
// image, σr 8); GRID_VALUE, GRID_SLICE and GRID_HELPERS are what this stage
// hands it. docs/SPEC.md has the layout; test/support/process-model.ts is
// darktable's arithmetic the GPU suite holds both to.

import { D50, EPSILON, KAPPA, REC709_FROM_XYZ, XYZ_FROM_709 } from "./lab";
import { HISTN, MAXN } from "./model";
import { SIHIST, THIST } from "./params";

/** A GLSL float literal that always carries a decimal point. */
export function glslLiteral(v: number): string {
  const s = v.toPrecision(10);
  if (/e/i.test(s)) {
    const [mantissa, exponent] = s.split(/e/i);
    const m = mantissa.includes(".") ? mantissa : `${mantissa}.0`;
    return `${m}e${Number(exponent)}`;
  }
  return s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, ".0") : `${s}.0`;
}

const lit = glslLiteral;

/** A row-major matrix as GLSL's column-major mat3 constructor takes it. */
const mat3 = (m: readonly (readonly number[])[]): string =>
  `mat3(${[0, 1, 2].flatMap((col) => [0, 1, 2].map((row) => lit(m[row][col]))).join(", ")})`;

const D50_VEC = `vec3(${D50.map(lit).join(", ")})`;

const LAB_F_GLSL = `
float cmCbrt(float v) {
  float r = exp2(log2(v) / 3.0);
  return r - (r * r * r - v) / (3.0 * r * r);
}
float cmLabF(float t) {
  return t > ${lit(EPSILON)} ? cmCbrt(t) : (${lit(KAPPA)} * t + 16.0) / 116.0;
}
`;

/** L* of a linear Rec.709 pixel, from Y alone. */
const LIGHTNESS_GLSL = `${LAB_F_GLSL}
float cmLightness(vec3 rgb) {
  return 116.0 * cmLabF(dot(vec3(${XYZ_FROM_709[1].map(lit).join(", ")}), rgb)) - 16.0;
}
`;

/** The bin process() reads the target histogram at, HISTN · L / 100
 *  truncated and kept to the table, taken against the bins' exact edges
 *  (25·k / 512) so no division's rounding moves a pixel a bin; then D, half
 *  the shift equalization makes to L* plus 50, clamped to [0, 100], or -1
 *  while either table is missing. */
const SHIFT_GLSL = `
float cmBin(float L) {
  float q = floor(L * ${lit(HISTN / 100)});
  if (L < q * ${lit(100 / HISTN)}) q -= 1.0;
  else if (L >= (q + 1.0) * ${lit(100 / HISTN)}) q += 1.0;
  return min(max(q, 0.0), ${lit(HISTN - 1)});
}
float cmShift(float L) {
  float t = texelFetch(${THIST}, ivec2(int(cmBin(L)), 0), 0).r * ${lit(HISTN)} - 1.0;
  if (t < 0.0) return -1.0;
  float k = texelFetch(${SIHIST}, ivec2(int(t), 0), 0).r * ${lit(HISTN)} - 1.0;
  if (k < 0.0) return -1.0;
  float e = equalization / 100.0;
  float ih = k * 100.0 / ${lit(HISTN)};
  return min(max(0.5 * ((L * (1.0 - e) + ih * e) - L) + 50.0, 0.0), 100.0);
}
`;

// ── The inline ───────────────────────────────────────────────────────────────

export const INLINE_HELPERS = `${LAB_F_GLSL}${SHIFT_GLSL}
float cmLabFInv(float f) {
  return f > ${lit(6 / 29)} ? f * f * f : (116.0 * f - 16.0) / ${lit(KAPPA)};
}
vec3 cmToLab(vec3 rgb) {
  vec3 xyz = ${mat3(XYZ_FROM_709)} * rgb / ${D50_VEC};
  vec3 f = vec3(cmLabF(xyz.x), cmLabF(xyz.y), cmLabF(xyz.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 cmFromLab(vec3 lab) {
  float fy = (lab.x + 16.0) / 116.0;
  vec3 f = vec3(fy + lab.y / 500.0, fy, fy - lab.z / 200.0);
  vec3 xyz = vec3(cmLabFInv(f.x), cmLabFInv(f.y), cmLabFInv(f.z)) * ${D50_VEC};
  return ${mat3(REC709_FROM_XYZ)} * xyz;
}
// get_clusters(): the pixel's share of target cluster c, unnormalized, by
// inverse squared distance; a cluster it sits on takes it whole.
float cmShare(vec2 ab, int c, bool hit) {
  vec2 t = ab - tMean[c];
  float d2 = dot(t, t);
  if (hit) return d2 > 1.0e-6 ? 0.0 : 1.0;
  return d2 > 1.0e-6 ? 1.0 / d2 : -1.0;
}
// The pixel through the mapping: L* by the histograms, smoothed by the pass's
// shift when it ran, a* and b* by each target cluster's paired source cluster
// (get_cluster_mapping), weighted by the pixel's share of it. Passes the pixel
// through until both sides were analysed at n clusters (kmeans orders them by
// weight: the largest in slot n - 1, nothing past it), the target by this
// edit's match (a pasted edit's matchKey names another photo's), and both
// tables are there.
vec3 cmTransfer(vec3 rgb, bool smoothed, float delta) {
  if (matchKey >= 0.0 && matchKey != tKey) return rgb;
  int n = clamp(clusters, 1, ${MAXN});
  float sourceTop = 0.0;
  float targetTop = 0.0;
  float beyond = 0.0;
  for (int k = 0; k < ${MAXN}; k++) {
    if (k == n - 1) {
      sourceTop = sWeight[k];
      targetTop = tWeight[k];
    } else if (k >= n) {
      beyond += abs(sWeight[k]) + abs(tWeight[k]);
    }
  }
  if (!(sourceTop > 0.0) || !(targetTop > 0.0) || beyond > 0.0) return rgb;
  vec3 lab = cmToLab(rgb);
  float D = cmShift(lab.x);
  if (D < 0.0) return rgb;
  if (smoothed) D = max(0.0, D + delta);
  float L = min(max(2.0 * (D - 50.0) + lab.x, 0.0), 100.0);

  float nearest = 3.4e38;
  for (int k = 0; k < ${MAXN}; k++) {
    if (k < n) {
      vec2 t = lab.yz - tMean[k];
      nearest = min(nearest, dot(t, t));
    }
  }
  bool hit = nearest < 1.0e-6;
  float total = 0.0;
  for (int k = 0; k < ${MAXN}; k++) {
    if (k < n) total += cmShare(lab.yz, k, hit);
  }

  float d = dominance / 100.0;
  vec2 ab = vec2(0.0);
  for (int c = 0; c < ${MAXN}; c++) {
    if (c < n) {
      float w = cmShare(lab.yz, c, hit);
      if (total > 0.0) w /= total;
      float best = 3.4e38;
      vec2 pairedMean = sMean[0];
      vec2 pairedSd = sVar[0];
      for (int k = 0; k < ${MAXN}; k++) {
        if (k < n) {
          vec2 dm = sMean[k] - tMean[c];
          float dw = sWeight[k] - tWeight[c];
          float dist = dot(dm, dm) * (1.0 - d) + 10000.0 * dw * dw * d;
          if (dist < best) {
            best = dist;
            pairedMean = sMean[k];
            pairedSd = sVar[k];
          }
        }
      }
      vec2 sd = tVar[c];
      vec2 ratio = vec2(sd.x > 0.0 ? pairedSd.x / sd.x : 0.0, sd.y > 0.0 ? pairedSd.y / sd.y : 0.0);
      ab += w * ((lab.yz - tMean[c]) * ratio + pairedMean);
    }
  }
  return cmFromLab(vec3(L, ab));
}
`;

export const INLINE_GLSL = `
if (on) {
  c.rgb = cmTransfer(c.rgb, blDraws > 0, blDraws > 0 ? stageResult.x + stageResult.y : 0.0);
}
`;

// ── What the bilateral grid smooths ─────────────────────────────────────────

/** The pass's own functions: D at a pixel, and the last draw's result, the
 *  smoothed shift as a half float in x and what that leaves in y. They follow
 *  core's slGridQuantize and slGridHalf. */
export const GRID_HELPERS = `${LIGHTNESS_GLSL}${SHIFT_GLSL}
vec4 cmResult(float delta) {
  float hi = slGridQuantize(delta);
  return vec4(hi, slGridHalf(delta - hi), 0.0, 1.0);
}
`;

/** D at a texel of the stage's input, 50 (no shift) while a table is missing. */
export const GRID_VALUE = `
  float D = cmShift(cmLightness(fetchInput(texel)));
  return D < 0.0 ? 50.0 : D;
`;

/** dt_bilateral_slice() with detail -1: the slope scaled as darktable's splat
 *  weighs a pixel. */
export const GRID_SLICE = `
  return cmResult(sigmas.z * 0.04 * (100.0 / (sigmas.x * sigmas.x)) * d);
`;
