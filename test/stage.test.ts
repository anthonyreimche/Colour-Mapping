// The stage contract the host relies on, and what a draw may cost. Unit tests
// can't run GLSL; the GPU spec (test/gpu) renders it.

import { describe, expect, it } from "vitest";
import { GRID_HELPERS, GRID_SLICE, GRID_VALUE, INLINE_GLSL, INLINE_HELPERS, glslLiteral } from "../src/glsl";
import { DEFAULT_SETTINGS, MAXN, SIGMA_R, SIGMA_S } from "../src/model";
import { DRAWS_KEY, LABELS, MATCH_KEY, SETTING_KEYS, SIHIST, STAGE_ID, TARGET_KEY, THIST } from "../src/params";
import { initRuntime } from "../src/rt";
import { MAX_DRAWS, PRIORITY, colourMappingStage } from "../src/stage";
import { fakeApi, type FakeGridPass } from "./support/fake-api";
import { inlineFetches } from "./support/fetch-budget";

initRuntime(fakeApi().api);
const stage = colourMappingStage();
const pass = stage.passes?.[0] as FakeGridPass | undefined;
const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
/** The grid's value and slice as the functions core wraps them in. */
const GRID_FUNCTIONS = `${GRID_HELPERS}
float slGridValue(ivec2 texel) {${GRID_VALUE}}
vec4 slGridSlice(float d, float value, vec4 sigmas) {${GRID_SLICE}}
`;

describe("the stage", () => {
  it("reads the edited image in linear Rec.709 after the tone mapper", () => {
    expect(stage).toMatchObject({
      id: STAGE_ID,
      name: "Colour Mapping",
      phase: "display-adjust",
      reads: "current",
      space: { encoding: "linear", primaries: "rec709" },
    });
  });

  it("runs ahead of Local Contrast, as darktable's colour mapping comes before its local contrast", () => {
    expect(PRIORITY).toBe(85);
    expect(stage.priority).toBeLessThan(90);
  });

  it("sleeps while off, and changes nothing until then", () => {
    expect(stage.dormantWhen).toEqual({ on: false });
    expect(INLINE_GLSL.trim().startsWith("if (on) {")).toBe(true);
  });

  it("can't run inside masks: a mask's bag would hold no source or target", () => {
    expect(stage.mask).toBeUndefined();
  });

  it("declares the switch, the sliders, the draw count and both sides' clusters", () => {
    const byKey = new Map(stage.uniforms.map((u) => [u.key, u]));
    expect([...byKey.keys()]).toEqual([...SETTING_KEYS, DRAWS_KEY, MATCH_KEY, "sMean", "sVar", "sWeight", "tMean", "tVar", "tWeight", TARGET_KEY]);
    for (const key of SETTING_KEYS) expect(byKey.get(key)?.default).toBe(DEFAULT_SETTINGS[key]);
    expect(byKey.get(DRAWS_KEY)?.default).toBe(0);
    // An edit matched before matches were named holds neither key.
    expect(byKey.get(MATCH_KEY)).toMatchObject({ glslType: "float", default: -1 });
    expect(byKey.get(TARGET_KEY)).toMatchObject({ glslType: "float", default: -1, computed: true });
    for (const key of ["sMean", "sVar", "tMean", "tVar"]) {
      expect(byKey.get(key)).toMatchObject({ glslType: "vec2", length: MAXN, default: new Array(2 * MAXN).fill(0) });
    }
    for (const key of ["sWeight", "tWeight"]) {
      expect(byKey.get(key)).toMatchObject({ glslType: "float", length: MAXN, default: new Array(MAXN).fill(0) });
    }
  });

  it("works the target's clusters and the draw count out per photo, and keeps the source's as an edit", () => {
    for (const u of stage.uniforms) expect(u.computed === true).toBe(u.key.startsWith("t") || u.key === DRAWS_KEY);
  });

  it("labels every control, each differently", () => {
    const labels = stage.uniforms.filter((u) => ![DRAWS_KEY, MATCH_KEY, TARGET_KEY].includes(u.key)).map((u) => u.label);
    expect(labels.slice(0, 4)).toEqual(SETTING_KEYS.map((k) => LABELS[k]));
    expect(new Set(labels).size).toBe(labels.length);
    for (const label of labels) expect(label).not.toMatch(/darktable/i);
  });

  // A paste or a preset brings the source and the count but not the photo's
  // target, so the inline passes the photo through until the target is the
  // one this edit was matched with, at its cluster count. Kmeans orders a
  // side's clusters by weight, so one analysed at the count has its largest
  // in slot n - 1 and nothing past it.
  it("passes the photo through unless both sides were analysed at its cluster count and the target is this match's", () => {
    const inline = code(INLINE_HELPERS);
    expect(inline).toMatch(/if \(matchKey >= 0\.0 && matchKey != tKey\) return rgb;/);
    expect(inline).toMatch(/k == n - 1/);
    expect(inline).toMatch(/k >= n/);
    expect(inline).not.toMatch(/sourceTotal|targetTotal/);
  });

  it("carries the source's table and its variant with the edit", () => {
    expect(stage.dataKeys).toEqual(["sourceHist", SIHIST]);
  });

  it("reads both tables from one-row half-float textures, the target's per photo", () => {
    expect(stage.textures).toEqual([
      { key: SIHIST, kind: "lut", width: 2048, height: 1, format: "r16f" },
      { key: THIST, kind: "lut", width: 2048, height: 1, format: "r16f", perPhoto: true },
    ]);
  });

  it("smooths D with core's bilateral grid at darktable's σs 50 and σr 8, for as many draws as the bag says, reading only equalization", () => {
    expect(stage.passes).toHaveLength(1);
    expect(pass?.grid).toEqual({
      value: GRID_VALUE,
      sigmaSpatial: 50,
      sigmaRange: 8,
      slice: GRID_SLICE,
      helpers: GRID_HELPERS,
      iterations: { key: DRAWS_KEY, max: MAX_DRAWS },
      uniforms: [stage.uniforms.find((u) => u.key === "equalization")],
    });
    expect([SIGMA_S, SIGMA_R]).toEqual([50, 8]);
    expect(MAX_DRAWS).toBe(1024);
  });
});

describe("a draw's cost", () => {
  // Core's pass owns the grid's own reads; D at a texel of the input is what
  // its splats and slice pay per pixel on top: the texel and two of the
  // 2048 × 1 tables.
  it("reads two table texels for a pixel's shift, and nothing else inline", () => {
    expect(inlineFetches("cmShift(0.0);", GRID_FUNCTIONS)).toBe(2);
    expect(inlineFetches("slGridValue(q);", GRID_FUNCTIONS)).toBe(3);
    expect(inlineFetches("slGridSlice(0.0, 50.0, vec4(1.0));", GRID_FUNCTIONS)).toBe(0);
    expect(inlineFetches(INLINE_GLSL, INLINE_HELPERS)).toBe(2);
  });

  // On D3D11, ANGLE turns a const array into indexable registers that FXC
  // fills for every pixel of every draw, and a local array indexed in a loop
  // the same per call site. The pass indexes nothing.
  it("declares no arrays and indexes nothing in what it hands the pass", () => {
    expect(code(GRID_FUNCTIONS)).not.toMatch(/\[/);
  });

  it("indexes only the uniform arrays in the inline, and declares none of its own", () => {
    const indexed = [...code(INLINE_HELPERS + INLINE_GLSL).matchAll(/(\w+)\[/g)].map((m) => m[1]);
    expect(indexed.length).toBeGreaterThan(0);
    for (const name of indexed) expect(["sMean", "sVar", "sWeight", "tMean", "tVar", "tWeight"]).toContain(name);
  });

  // A gradient sample reached from a loop makes ANGLE flatten every branch
  // around it on D3D11. Sampling is linear, so a table read must be exact.
  it("reads only through fetchInput and texelFetch, and takes no derivatives", () => {
    for (const src of [GRID_FUNCTIONS, INLINE_HELPERS, INLINE_GLSL]) {
      expect(code(src)).not.toMatch(/\b(texture|textureLod|textureGrad|textureProj|readPrev4?|readSource|dFdx|dFdy|fwidth)\s*\(/);
    }
    const fetched = [...code(GRID_FUNCTIONS + INLINE_HELPERS).matchAll(/texelFetch\((\w+)/g)].map((m) => m[1]);
    expect(new Set(fetched)).toEqual(new Set([SIHIST, THIST]));
  });

  it("uses only GLSL ES 3.00", () => {
    for (const src of [GRID_FUNCTIONS, INLINE_HELPERS, INLINE_GLSL]) {
      expect(code(src)).not.toMatch(
        /\b(findMSB|findLSB|bitCount|bitfieldExtract|bitfieldInsert|bitfieldReverse|ldexp|frexp|umulExtended|imulExtended|uaddCarry|usubBorrow|packUnorm4x8|fma)\s*\(/,
      );
    }
  });

  // The inline shares the develop program, so it keeps its ints small (a
  // table index, a cluster count) and its maths in float; core's pass sets
  // its own precision.
  it("leaves every program's precision to core", () => {
    for (const src of [GRID_HELPERS, INLINE_HELPERS + INLINE_GLSL]) expect(code(src)).not.toMatch(/\bprecision\b/);
    expect(code(INLINE_HELPERS + INLINE_GLSL)).not.toMatch(/\b(uint|floatBitsTo|intBitsTo|uintBitsTo)/);
  });

  it("names no GLSL built-in, reserved word or uniform as a local", () => {
    const reserved = ["step", "smooth", "filter", "active", "input", "output", "sample", "half", "fixed", "common", "partition", "union", "long", "short"];
    const keys = [...stage.uniforms.map((u) => u.key), SIHIST, THIST];
    for (const src of [GRID_FUNCTIONS, INLINE_HELPERS + INLINE_GLSL]) {
      for (const name of [...reserved, ...keys]) {
        expect(src).not.toMatch(new RegExp(`\\b(int|float|bool|vec[234]|ivec[234]|uint)\\s+${name}\\b`));
      }
    }
  });

  it("writes float literals GLSL ES accepts", () => {
    expect(glslLiteral(1)).toBe("1.0");
    expect(glslLiteral(2 ** -14)).toContain(".");
    for (const src of [GRID_FUNCTIONS, INLINE_HELPERS]) expect(code(src)).not.toMatch(/[^\w.]\d+e-?\d/);
  });
});
