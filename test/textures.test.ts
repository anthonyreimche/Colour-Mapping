// The two tables' texture providers: the source's from the asking frame's
// bag, by a content-named variant; the target's per photo, from memory or the
// photo's data when its edit holds a target. The analysis variant has no
// data, so a capture never waits.

import { describe, expect, it } from "vitest";
import { encodeTable, encodeTableText, tableVariant, textureEntry } from "../src/encoding";
import { invertHistogram } from "../src/model";
import { ANALYSIS_VARIANT, MATCH_KEY, SOURCE_HIST_KEY, STAGE_ID, TARGET_KEY, THIST, THIST_DATA, TARGET_KEYS, qualified } from "../src/params";
import type { EditState, StageTextureData } from "../src/safelight";
import { Tables } from "../src/textures";
import { PARAMS, fakeApi } from "./support/fake-api";
import { VECTORS } from "./support/vectors";

const sourceTable = invertHistogram(VECTORS.histograms[0].hist);
const sourceText = encodeTableText(sourceTable);
const targetHist = Int32Array.from(VECTORS.histograms[1].hist);

const entries = (data: Float32Array | Uint8Array | undefined): number[] => Array.from(data ?? [], textureEntry);

/** The bag of a photo a match has found a target in, and of one never matched. */
const MATCHED = { [qualified(TARGET_KEYS.weight)]: [0.2, 0.3, 0.5, 0, 0] };
const UNMATCHED = { [qualified("on")]: true };

/** The bag of an edit matched by the match with key `key`. */
const matchedBy = (key: number) => ({ ...MATCHED, [qualified(MATCH_KEY)]: key, [qualified(TARGET_KEY)]: key });

/** A photo's stored history, standing on one step with `bag`. */
const storedAt = (photoId: string, bag: Record<string, unknown>): EditState => ({
  photoId,
  currentIndex: 0,
  stack: [{ timestamp: 0, label: "Colour Mapping: match to source", params: PARAMS, paramBag: bag }],
});

describe("the source's table", () => {
  it("comes from the bag of the frame that asks for it", async () => {
    const tables = new Tables(fakeApi().api);
    const tex = await tables.source(tableVariant(sourceText), { [qualified(SOURCE_HIST_KEY)]: sourceText });
    expect(tex).toMatchObject({ width: 2048, height: 1, format: "r16f" });
    expect(entries(tex?.data)).toEqual(Array.from(sourceTable));
  });

  it("is none for a variant its bag's table isn't named by, or with no bag", async () => {
    const tables = new Tables(fakeApi().api);
    expect(await tables.source("s0000000000000000", { [qualified(SOURCE_HIST_KEY)]: sourceText })).toBeNull();
    expect(await tables.source(tableVariant(sourceText), {})).toBeNull();
    expect(await tables.source(tableVariant(sourceText))).toBeNull();
  });

  it("comes from memory once held, bag or none", async () => {
    const tables = new Tables(fakeApi().api);
    expect(tables.rememberSource(sourceText)).toBe(tableVariant(sourceText));
    expect(entries((await tables.source(tableVariant(sourceText)))?.data)).toEqual(Array.from(sourceTable));
  });

  it("is none in an analysis", async () => {
    const tables = new Tables(fakeApi().api);
    tables.rememberSource(sourceText);
    expect(await tables.source(ANALYSIS_VARIANT, { [qualified(SOURCE_HIST_KEY)]: sourceText })).toBeNull();
  });

  it("is handed over with a new version each time", async () => {
    const tables = new Tables(fakeApi().api);
    tables.rememberSource(sourceText);
    const a = await tables.source(tableVariant(sourceText));
    const b = await tables.source(tableVariant(sourceText));
    expect(b?.version).toBeGreaterThan(a?.version ?? Infinity);
  });
});

describe("the photo's own histogram", () => {
  it("comes from the photo's data, read once", async () => {
    const rig = fakeApi();
    rig.photoData.set(`photo-7/${THIST_DATA}`, encodeTable(targetHist));
    const tables = new Tables(rig.api);
    expect(entries((await tables.target("photo-7", MATCHED))?.data)).toEqual(Array.from(targetHist));
    rig.photoData.clear();
    expect(entries((await tables.target("photo-7", MATCHED))?.data)).toEqual(Array.from(targetHist));
    expect(rig.reads).toEqual([`photo-7/${THIST_DATA}`]);
  });

  it("is none for a photo never matched, or with data it can't read, and in an analysis", async () => {
    const rig = fakeApi();
    rig.photoData.set(`photo-8/${THIST_DATA}`, new Uint8Array([1, 2, 3]));
    const tables = new Tables(rig.api);
    expect(await tables.target("photo-7", MATCHED)).toBeNull();
    expect(await tables.target("photo-8", MATCHED)).toBeNull();
    tables.setTarget(ANALYSIS_VARIANT, targetHist, 11);
    expect(await new Tables(rig.api).target(ANALYSIS_VARIANT, MATCHED)).toBeNull();
  });

  // A photo with no match has no data to read: asking the host for it only
  // logs a missing file in the main process, once for every photo drawn.
  it("reads no data for a photo whose edit holds no target", async () => {
    const rig = fakeApi();
    rig.photoData.set(`photo-7/${THIST_DATA}`, encodeTable(targetHist));
    const tables = new Tables(rig.api);
    expect(await tables.target("photo-7", UNMATCHED)).toBeNull();
    expect(await tables.target("photo-7", {})).toBeNull();
    expect(rig.reads).toEqual([]);
  });

  it("is asked for again once a photo it was declined for shows a target", () => {
    const rig = fakeApi();
    const tables = new Tables(rig.api);
    void tables.target("photo-7", UNMATCHED);
    tables.noteBag("photo-7", UNMATCHED);
    tables.noteBag("photo-6", MATCHED);
    expect(rig.dropped).toEqual([]);
    tables.noteBag("photo-7", MATCHED);
    tables.noteBag("photo-7", MATCHED);
    expect(rig.dropped).toEqual([[STAGE_ID, THIST, "photo-7"]]);
  });

  it("is made again after a match, the photo's frames asking for it anew", async () => {
    const rig = fakeApi();
    rig.photoData.set(`photo-7/${THIST_DATA}`, encodeTable(targetHist));
    const tables = new Tables(rig.api);
    await tables.target("photo-7", MATCHED);
    const next = invertHistogram(targetHist);
    tables.setTarget("photo-7", next, 11);
    expect(rig.dropped).toEqual([[STAGE_ID, THIST, "photo-7"]]);
    expect(entries((await tables.target("photo-7", UNMATCHED))?.data)).toEqual(Array.from(next));
  });
});

describe("the photo's own histogram as its edit moves", () => {
  // Core asks again for a dropped variant at once, with the bag the live view
  // last drew: the step before the undo, which holds no target.
  it("is had for an undo back to a match, though the host asks again with the step it last drew", async () => {
    const rig = fakeApi([{ id: "photo-3", filename: "P1060003.RW2" }]);
    rig.photoData.set(`photo-3/${THIST_DATA}`, encodeTable(targetHist));
    const tables = new Tables(rig.api);
    rig.open("photo-3", UNMATCHED);
    const drawn = rig.develop().paramBag;
    expect(await tables.target("photo-3", drawn)).toBeNull();
    const asked: Promise<StageTextureData | null>[] = [];
    rig.onDrop = () => void asked.push(tables.target("photo-3", drawn));
    rig.replace(matchedBy(11));
    tables.noteBag("photo-3", rig.develop().paramBag);
    expect(asked).toHaveLength(1);
    expect(entries((await asked[0])?.data)).toEqual(Array.from(targetHist));
    tables.noteBag("photo-3", matchedBy(11));
    expect(asked).toHaveLength(1);
  });

  it("is read again once another window's match gives the photo a new target, and only then", async () => {
    const rig = fakeApi([{ id: "photo-4", filename: "IMG_0004.CR3" }]);
    rig.open("photo-4", matchedBy(11));
    const tables = new Tables(rig.api);
    expect(await tables.target("photo-4", matchedBy(11))).toBeNull();
    tables.noteBag("photo-4", { ...matchedBy(11), [qualified("dominance")]: 40 });
    expect(rig.dropped).toEqual([]);
    rig.photoData.set(`photo-4/${THIST_DATA}`, encodeTable(targetHist));
    tables.noteBag("photo-4", matchedBy(12));
    expect(rig.dropped).toEqual([[STAGE_ID, THIST, "photo-4"]]);
    expect(entries((await tables.target("photo-4", matchedBy(12)))?.data)).toEqual(Array.from(targetHist));
  });

  it("lets go of a table held from before another window's match", async () => {
    const rig = fakeApi([{ id: "photo-4", filename: "IMG_0004.CR3" }]);
    rig.open("photo-4", matchedBy(11));
    rig.photoData.set(`photo-4/${THIST_DATA}`, encodeTable(targetHist));
    const tables = new Tables(rig.api);
    await tables.target("photo-4", matchedBy(11));
    const next = invertHistogram(targetHist);
    rig.photoData.set(`photo-4/${THIST_DATA}`, encodeTable(next));
    tables.noteBag("photo-4", matchedBy(12));
    expect(rig.dropped).toEqual([[STAGE_ID, THIST, "photo-4"]]);
    expect(entries((await tables.target("photo-4", matchedBy(12)))?.data)).toEqual(Array.from(next));
  });
});

describe("a virtual copy's histogram", () => {
  const photos = [
    { id: "master-1", filename: "colour-chart.png" },
    { id: "copy-1", filename: "colour-chart.png", copyOf: "master-1", copyName: "copy" },
    { id: "copy-2", filename: "colour-chart.png", copyOf: "master-1", copyName: "copy 2" },
  ];

  it("comes from its master when the copy's edit stands on the master's match, and is kept as the copy's own", async () => {
    const rig = fakeApi(photos);
    rig.open("copy-1", matchedBy(11));
    rig.photoData.set(`master-1/${THIST_DATA}`, encodeTable(targetHist));
    rig.edits.set("master-1", storedAt("master-1", matchedBy(11)));
    const tables = new Tables(rig.api);
    expect(entries((await tables.target("copy-1", matchedBy(11)))?.data)).toEqual(Array.from(targetHist));
    expect(rig.photoData.get(`copy-1/${THIST_DATA}`)).toEqual(encodeTable(targetHist));
  });

  it("comes from another copy of the same master that holds the match", async () => {
    const rig = fakeApi(photos);
    rig.open("copy-1", matchedBy(11));
    rig.photoData.set(`master-1/${THIST_DATA}`, encodeTable(invertHistogram(targetHist)));
    rig.edits.set("master-1", storedAt("master-1", matchedBy(12)));
    rig.photoData.set(`copy-2/${THIST_DATA}`, encodeTable(targetHist));
    rig.edits.set("copy-2", storedAt("copy-2", matchedBy(11)));
    const tables = new Tables(rig.api);
    expect(entries((await tables.target("copy-1", matchedBy(11)))?.data)).toEqual(Array.from(targetHist));
  });

  it("is none when no photo of the same file stands on the copy's match", async () => {
    const rig = fakeApi(photos);
    rig.open("copy-1", matchedBy(11));
    rig.photoData.set(`master-1/${THIST_DATA}`, encodeTable(targetHist));
    rig.edits.set("master-1", storedAt("master-1", matchedBy(12)));
    const tables = new Tables(rig.api);
    expect(await tables.target("copy-1", matchedBy(11))).toBeNull();
    expect(rig.photoData.has(`copy-1/${THIST_DATA}`)).toBe(false);
    expect(rig.reads).toEqual([`copy-1/${THIST_DATA}`]);
  });
});

describe("registration", () => {
  it("serves both keys through the host, the source's with the asking bag", async () => {
    const rig = fakeApi();
    const tables = new Tables(rig.api);
    tables.register();
    const provide = rig.providers.get(`${STAGE_ID}/sihist`);
    const tex = await provide?.(tableVariant(sourceText), new AbortController().signal, { [qualified(SOURCE_HIST_KEY)]: sourceText });
    expect(entries(tex?.data)).toEqual(Array.from(sourceTable));
    tables.unregister();
    expect(rig.providers.get(`${STAGE_ID}/sihist`)).toBeNull();
    expect(rig.providers.get(`${STAGE_ID}/thist`)).toBeNull();
  });
});
