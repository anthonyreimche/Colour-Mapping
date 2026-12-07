// The param-bag contract: what the panel and the match write, and how any bag
// (pasted, from a preset, hand-edited) reads back.

import { describe, expect, it } from "vitest";
import { encodeTableText, tableVariant } from "../src/encoding";
import { DEFAULT_SETTINGS, MAXN, invertHistogram, type Clusters } from "../src/model";
import {
  STAGE_ID,
  clustersPatch,
  drawsFor,
  matchPatch,
  qualified,
  readEdit,
  rederivePatch,
  resetPatch,
  settingsPatch,
  usableTarget,
  type SourceAnalysis,
} from "../src/params";
import { initRuntime } from "../src/rt";
import { colourMappingStage } from "../src/stage";
import { GRID_DRAWS, fakeApi } from "./support/fake-api";
import { VECTORS } from "./support/vectors";

initRuntime(fakeApi().api);

const clusters = (n: number, base: number): Clusters => ({
  mean: Array.from({ length: 2 * n }, (_, i) => base + i),
  sd: Array.from({ length: 2 * n }, (_, i) => 1 + i / 10),
  weight: Array.from({ length: n }, () => 1 / n),
});

/** Clusters as kmeans hands them: in ascending order of weight. */
const analysed = (n: number, base: number): Clusters => ({
  ...clusters(n, base),
  weight: Array.from({ length: n }, (_, i) => (i + 1) / ((n * (n + 1)) / 2)),
});

const table = invertHistogram(VECTORS.histograms[0].hist);
const source: SourceAnalysis = { n: 3, clusters: clusters(3, 10), hist: encodeTableText(table) };

describe("reading a bag", () => {
  it("reads an empty bag as the defaults, with no clusters and no table", () => {
    const e = readEdit({});
    expect(e).toMatchObject(DEFAULT_SETTINGS);
    expect(e.source.weight).toEqual(new Array(MAXN).fill(0));
    expect(e.target.mean).toEqual(new Array(2 * MAXN).fill(0));
    expect(e.sourceHist).toBe("");
  });

  it("keeps values in range and whole clusters", () => {
    const e = readEdit({
      [qualified("clusters")]: 9.4,
      [qualified("dominance")]: -5,
      [qualified("equalization")]: 250,
      [qualified("on")]: 1,
    });
    expect(e).toMatchObject({ clusters: 5, dominance: 0, equalization: 100, on: true });
    expect(readEdit({ [qualified("clusters")]: 2.6 }).clusters).toBe(3);
    expect(readEdit({ [qualified("clusters")]: Number.NaN }).clusters).toBe(3);
  });

  // The stage's uniforms take the bag's values as they are, so the edit read
  // from it does too.
  it("keeps dominance and equalization as the stage renders them, off the slider's step", () => {
    expect(readEdit({ [qualified("dominance")]: 50.37, [qualified("equalization")]: 49.6 })).toMatchObject({ dominance: 50.37, equalization: 49.6 });
  });

  it("pads short arrays and drops ones of the wrong type", () => {
    const e = readEdit({ [qualified("sMean")]: [1, 2], [qualified("tWeight")]: "x", [qualified("sVar")]: [1, Number.NaN, 3] });
    expect(e.source.mean).toEqual([1, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(e.source.sd.slice(0, 3)).toEqual([1, 0, 3]);
    expect(e.target.weight).toEqual([0, 0, 0, 0, 0]);
  });
});

describe("a match", () => {
  const target = clusters(3, -20);
  const patch = matchPatch({ ...DEFAULT_SETTINGS, dominance: 40, equalization: 70 }, source, target);

  it("switches the transfer on with the source's clusters and table, and the photo's own", () => {
    expect(patch[qualified("on")]).toBe(true);
    expect(patch[qualified("clusters")]).toBe(3);
    expect(patch[qualified("sMean")]).toEqual([10, 11, 12, 13, 14, 15, 0, 0, 0, 0]);
    expect(patch[qualified("sWeight")]).toEqual([1 / 3, 1 / 3, 1 / 3, 0, 0]);
    expect(patch[qualified("tMean")]).toEqual([-20, -19, -18, -17, -16, -15, 0, 0, 0, 0]);
    expect(patch[qualified("sourceHist")]).toBe(source.hist);
    expect(patch[qualified("sihist")]).toBe(tableVariant(source.hist));
  });

  it("keeps the photo's dominance and equalization, and runs the smoothing", () => {
    expect(patch[qualified("dominance")]).toBeUndefined();
    expect(patch[qualified("equalization")]).toBeUndefined();
    expect(patch[qualified("blDraws")]).toBe(GRID_DRAWS);
  });

  it("writes only keys of the stage", () => {
    for (const key of Object.keys(patch)) expect(key.startsWith(`${STAGE_ID}.`)).toBe(true);
  });

  it("reads back as it was written", () => {
    const e = readEdit(patch);
    expect(e.on).toBe(true);
    expect(e.source.mean.slice(0, 6)).toEqual(source.clusters.mean);
    expect(e.target.sd.slice(0, 6)).toEqual(target.sd);
    expect(e.sourceHist).toBe(source.hist);
  });
});

// The target is the photo's own analysis, worked out per photo and never
// pasted. A paste or a preset brings the switch, the cluster count and a
// source; the photo's target only counts when its last match was at that
// count and was the match this edit was made with.
describe("the draw count for a photo that was never opened in Develop", () => {
  const input = (paramBag: Record<string, unknown>) => ({
    photo: { id: "p" } as never,
    paramBag,
    sourceSize: { width: 6000, height: 4000 },
    readSourceSample: async () => null,
  });
  const draws = async (bag: Record<string, unknown>) => colourMappingStage().computeUniforms?.(input(bag));
  const matched = matchPatch(DEFAULT_SETTINGS, { n: 5, clusters: analysed(5, 10), hist: source.hist }, analysed(5, -20));

  it("is what the stored match needs, whatever draw count is stored", async () => {
    expect(await draws({ ...matched, [qualified("blDraws")]: 0 })).toEqual({ blDraws: GRID_DRAWS });
  });

  it("is nothing for a paste that brought the edit without this photo's target", async () => {
    const { [qualified("tMean")]: _m, [qualified("tVar")]: _v, [qualified("tWeight")]: _w, [qualified("tKey")]: _k, ...edit } = matched;
    expect(await draws({ ...edit, [qualified("blDraws")]: GRID_DRAWS })).toEqual({ blDraws: 0 });
  });

  it("is nothing for a photo with no edit", async () => {
    expect(await draws({})).toEqual({ blDraws: 0 });
  });
});

describe("the photo's target", () => {
  const five: SourceAnalysis = { n: 5, clusters: analysed(5, 10), hist: source.hist };
  const three: SourceAnalysis = { n: 3, clusters: analysed(3, 30), hist: source.hist };
  const matchedAtFive = matchPatch(DEFAULT_SETTINGS, five, analysed(5, -20));
  const computed = (bag: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(bag).filter(([key]) => ["tMean", "tVar", "tWeight", "tKey"].some((k) => key === qualified(k))));
  const elsewhere = matchPatch(DEFAULT_SETTINGS, three, analysed(3, 5));
  const edit = (bag: Record<string, unknown>) => Object.fromEntries(Object.entries(bag).filter(([key]) => !(key in computed(bag))));
  const pasted = { ...matchedAtFive, ...edit(elsewhere) };

  it("counts once matched", () => {
    expect(usableTarget(readEdit(matchedAtFive))).toBe(true);
    expect(drawsFor(readEdit(matchedAtFive))).toBe(GRID_DRAWS);
  });

  it("doesn't count under a pasted source of another cluster count, so the paste has no effect until matched", () => {
    const e = readEdit(pasted);
    expect(e.clusters).toBe(3);
    expect(usableTarget(e)).toBe(false);
    expect(drawsFor(e)).toBe(0);
    expect(rederivePatch({ ...pasted, [qualified("blDraws")]: GRID_DRAWS })).toEqual({ [qualified("blDraws")]: 0 });
  });

  it("doesn't count under a pasted source at the same cluster count either", () => {
    const fiveElsewhere = matchPatch(DEFAULT_SETTINGS, { ...five, clusters: analysed(5, 40) }, analysed(5, 7));
    const e = readEdit({ ...matchedAtFive, ...edit(fiveElsewhere) });
    expect(e.clusters).toBe(5);
    expect(usableTarget(e)).toBe(false);
  });

  it("counts again once matched after the paste, the match changing the edit itself", () => {
    const rematched = { ...pasted, ...matchPatch(readEdit(pasted), three, analysed(3, -20)) };
    expect(usableTarget(readEdit(rematched))).toBe(true);
    expect(edit(rematched)).not.toEqual(edit(pasted));
  });

  it("names each match by its target, as a whole number a float holds exactly", () => {
    const key = matchedAtFive[qualified("matchKey")];
    expect(key).toBe(matchedAtFive[qualified("tKey")]);
    expect(Number.isInteger(key) && (key as number) > 0 && (key as number) < 2 ** 24).toBe(true);
    expect(matchPatch(DEFAULT_SETTINGS, five, analysed(5, -21))[qualified("matchKey")]).not.toBe(key);
    expect(matchPatch({ ...DEFAULT_SETTINGS, dominance: 3 }, five, analysed(5, -20))[qualified("matchKey")]).toBe(key);
  });

  it("counts in an edit matched before the match was named, while at its cluster count", () => {
    const { [qualified("matchKey")]: _m, [qualified("tKey")]: _t, ...older } = matchedAtFive;
    expect(usableTarget(readEdit(older))).toBe(true);
    expect(usableTarget(readEdit({ ...older, [qualified("clusters")]: 3 }))).toBe(false);
    expect(usableTarget(readEdit({ ...older, [qualified("clusters")]: 5, [qualified("tWeight")]: [0.5, 0.5, 0, 0, 0] }))).toBe(false);
  });
});

describe("the smoothing's draws", () => {
  const matched = readEdit(matchPatch(DEFAULT_SETTINGS, source, clusters(3, -20)));

  it("run while the transfer is on, equalises and has both sides", () => {
    expect(drawsFor(matched)).toBe(GRID_DRAWS);
    expect(drawsFor({ ...matched, on: false })).toBe(0);
    expect(drawsFor({ ...matched, target: { ...matched.target, weight: [0, 0, 0, 0, 0] } })).toBe(0);
  });

  // darktable runs the bilateral grid only for equalization above 0.1 %.
  it("stop at an equalization of 0.1 % or less", () => {
    expect(drawsFor({ ...matched, equalization: 0.1 })).toBe(0);
    expect(drawsFor({ ...matched, equalization: 0.11 })).toBe(GRID_DRAWS);
    expect(drawsFor({ ...matched, equalization: 0 })).toBe(0);
  });

  it("follow each setting a slider writes", () => {
    const p = settingsPatch({ ...matched, equalization: 0 }, ["equalization"]);
    expect(p).toEqual({ [qualified("equalization")]: 0, [qualified("blDraws")]: 0 });
  });

  it("are put right in a bag that disagrees, and left alone in one that agrees or isn't ours", () => {
    const bag = { ...matchPatch(DEFAULT_SETTINGS, source, clusters(3, -20)), [qualified("blDraws")]: 0 };
    expect(rederivePatch(bag)).toEqual({ [qualified("blDraws")]: GRID_DRAWS });
    expect(rederivePatch({ ...bag, [qualified("blDraws")]: GRID_DRAWS })).toBeNull();
    expect(rederivePatch({ "other.stage.on": true })).toBeNull();
    expect(rederivePatch({ ...bag, [qualified("equalization")]: 0.3 })).toEqual({ [qualified("blDraws")]: GRID_DRAWS });
    // A pasted switch without a target: nothing to smooth.
    expect(rederivePatch({ [qualified("on")]: true, [qualified("blDraws")]: GRID_DRAWS })).toEqual({ [qualified("blDraws")]: 0 });
  });
});

describe("changing the number of clusters", () => {
  it("clears the source and the target and switches the transfer off, as in darktable", () => {
    const p = clustersPatch(4);
    expect(p[qualified("clusters")]).toBe(4);
    expect(p[qualified("on")]).toBe(false);
    for (const key of ["sMean", "sVar", "tMean", "tVar"]) expect(p[qualified(key)]).toEqual(new Array(2 * MAXN).fill(0));
    for (const key of ["sWeight", "tWeight"]) expect(p[qualified(key)]).toEqual(new Array(MAXN).fill(0));
    expect(p[qualified("sourceHist")]).toBe("");
    expect(p[qualified("sihist")]).toBe("");
    expect(p[qualified("blDraws")]).toBe(0);
  });
});

describe("reset", () => {
  it("puts back the defaults with nothing analysed", () => {
    const e = readEdit(resetPatch());
    expect(e).toMatchObject(DEFAULT_SETTINGS);
    expect(e.sourceHist).toBe("");
    expect(drawsFor(e)).toBe(0);
  });
});
