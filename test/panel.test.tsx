// The panel: darktable's controls in its order, the two buttons and when they
// can be pressed, what each writes and the undo steps each makes.

import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ANALYSIS_BAG, analyseFrame, asSource } from "../src/analysis";
import { encodeTable } from "../src/encoding";
import { activate, deactivate } from "../src/index";
import { labToCss } from "../src/lab";
import { DEFAULT_SETTINGS, MAXN } from "../src/model";
import { ColourMappingOff, ColourMappingPanel } from "../src/Panel";
import { SIHIST, STAGE_ID, THIST, THIST_DATA, clustersPatch, matchPatch, qualified, readEdit } from "../src/params";
import { React } from "../src/rt";
import { SOURCE_SETTING, store, type AppSource } from "../src/store";
import { GRID_DRAWS, fakeApi } from "./support/fake-api";
import { SOURCE_IMAGE, TARGET_IMAGE, referenceFrame } from "./support/frames";

const sourceFrame = referenceFrame(SOURCE_IMAGE);
const targetFrame = referenceFrame(TARGET_IMAGE);

async function sourceOf(photoId: string, name: string, n = 3): Promise<AppSource> {
  return { ...asSource(n, await analyseFrame(sourceFrame, n)), photoId, name };
}

function setup(bag: Record<string, unknown> = {}, Body: React.ComponentType = ColourMappingPanel) {
  const rig = fakeApi([
    { id: "photo-1", filename: "IMG_0001.CR3" },
    { id: "photo-2", filename: "IMG_0002.CR3" },
  ]);
  rig.open("photo-1", { [qualified("on")]: true, ...bag });
  activate(rig.api);
  const view = render(<Body />);
  const slider = (label: string) => {
    const s = rig.sliders(view.container).find((x) => x.label === label);
    if (!s) throw new Error(`no slider ${label}`);
    return s;
  };
  const button = (name: string) => view.getByRole("button", { name }) as HTMLButtonElement;
  return { rig, view, slider, button, edit: () => readEdit(rig.develop().paramBag) };
}

afterEach(() => {
  cleanup();
  deactivate();
});

describe("ColourMappingPanel", () => {
  it("shows darktable's controls in its order, at the defaults", () => {
    const { rig, view } = setup();
    expect(view.queryByRole("switch")).toBeNull();
    expect([...view.container.querySelectorAll("[data-field] > span")].map((el) => el.textContent)).toEqual(["Source Clusters", "Target Clusters"]);
    expect(view.getAllByRole("button").map((b) => b.textContent)).toEqual(["Use as source", "Match to source"]);
    expect(rig.sliders(view.container).map((s) => [s.label, s.value, s.min, s.max, s.step, s.defaultValue])).toEqual([
      ["Clusters", 3, 1, 5, 1, 3],
      ["Dominance", 100, 0, 100, 1, 100],
      ["Equalization", 50, 0, 100, 1, 50],
    ]);
  });

  // Core panels title their controls in Title Case and keep slider labels
  // short enough for the Slider's label column, so a row never wraps.
  it("labels its controls as the core panels beside it do", () => {
    const { rig, view } = setup();
    const labels = [
      ...[...view.container.querySelectorAll("[data-field] > span")].map((el) => el.textContent ?? ""),
      ...rig.sliders(view.container).map((s) => s.label),
    ];
    for (const label of labels) {
      for (const word of label.split(" ")) expect(word[0]).toBe(word[0].toUpperCase());
    }
    for (const s of rig.sliders(view.container)) expect(s.label.length).toBeLessThanOrEqual(12);
  });

  it("insets its content as the core panels do", () => {
    const { view } = setup();
    expect((view.container.firstElementChild as HTMLElement).style.padding).toBe("12px");
  });

  // Two buttons that don't fit side by side in a narrow dock go one above
  // the other, each a full row, rather than one wrapping its label.
  it("keeps each button's label on one line, sharing the row only while both fit", () => {
    const { button } = setup();
    const row = button("Use as source").parentElement as HTMLElement;
    expect(row.style.flexWrap).toBe("wrap");
    for (const name of ["Use as source", "Match to source"]) {
      const style = button(name).style;
      expect([style.flex, style.minWidth, style.whiteSpace]).toEqual(["1 1 0px", "max-content", "nowrap"]);
    }
  });

  it("explains every control in a tooltip, in Canadian spelling, naming no other program", () => {
    const { view } = setup();
    const tips = [...view.container.querySelectorAll("[title]")].map((el) => el.getAttribute("title") ?? "");
    expect(tips.length).toBeGreaterThanOrEqual(7);
    for (const tip of tips) {
      expect(tip.length).toBeGreaterThan(10);
      expect(tip).not.toMatch(/darktable|color|analyse|equalis/i);
    }
    expect(view.container.textContent).not.toMatch(/darktable|color\b|equalis/i);
    expect(view.getByRole("button", { name: "Use as source" }).title).toBe("Analyze this photo as the colour source");
  });

  // Core's Slider prints the bare value, so no tooltip may promise a unit it never shows.
  it("names no unit in a slider's tooltip that its value doesn't show", () => {
    const { rig, view } = setup();
    for (const s of rig.sliders(view.container)) expect(s.title ?? "").not.toMatch(/percent|%/i);
  });

  it("puts each control's tooltip on the control itself, not on a wrapper", () => {
    const { rig, view } = setup();
    expect(rig.sliders(view.container).map((s) => [s.label, s.title])).toEqual([
      ["Clusters", "Number of clusters to find in the photo. Changing it resets all clusters"],
      ["Dominance", "How clusters are paired. Low values: by colour proximity, high values: by colour dominance"],
      ["Equalization", "Level of histogram equalization: how far the photo's tones move toward the source's"],
    ]);
    for (const el of view.container.querySelectorAll("[data-slider], label")) expect(el.parentElement?.hasAttribute("title")).toBe(false);
  });

  it("draws each cluster as darktable does: a 3 × 3 block, the mean at its centre", () => {
    const target = { mean: [10, -20, 0, 0, 0, 0], sd: [5, 4, 0, 0, 0, 0], weight: [0.2, 0.3, 0.5] };
    const { view } = setup({
      [qualified("tMean")]: [...target.mean, 0, 0, 0, 0],
      [qualified("tVar")]: [...target.sd, 0, 0, 0, 0],
      [qualified("tWeight")]: [...target.weight, 0, 0],
    });
    const strips = view.container.querySelectorAll("[data-field]");
    const cells = [...strips[1].querySelectorAll<HTMLElement>("[data-swatch]")];
    expect(cells).toHaveLength(9 * DEFAULT_SETTINGS.clusters);
    const css = (lab: number[]) => {
      const probe = document.createElement("div");
      probe.style.background = labToCss(lab);
      return probe.style.background;
    };
    expect(cells[4].style.background).toBe(css([53.390011, 10, -20]));
    expect(cells[0].style.background).toBe(css([53.390011, 5, -24]));
    expect(cells[8].style.background).toBe(css([53.390011, 15, -16]));
  });

  it("shows no target for a photo whose own target doesn't fit its pasted source", async () => {
    const five = { n: 5, clusters: (await analyseFrame(sourceFrame, 5)).clusters, hist: (await sourceOf("x", "x")).hist };
    const target = (await analyseFrame(targetFrame, 5)).clusters;
    const three = await sourceOf("photo-2", "IMG_0002.CR3", 3);
    const elsewhere = matchPatch(DEFAULT_SETTINGS, three, (await analyseFrame(sourceFrame, 3)).clusters);
    const computedKeys = ["tMean", "tVar", "tWeight", "tKey"].map(qualified);
    const pastedEdit = Object.fromEntries(Object.entries(elsewhere).filter(([key]) => !computedKeys.includes(key)));
    const { view } = setup({ ...matchPatch(DEFAULT_SETTINGS, five, target), ...pastedEdit });
    const cells = [...view.container.querySelectorAll("[data-field]")[1].querySelectorAll<HTMLElement>("[data-swatch]")];
    expect(cells).toHaveLength(9 * 3);
    const probe = document.createElement("div");
    probe.style.background = labToCss([53.390011, 0, 0]);
    for (const cell of cells) expect(cell.style.background).toBe(probe.style.background);
  });

  it("can't match before a colour source is set, and names the source once one is", async () => {
    const { rig, button } = setup();
    expect(button("Match to source").disabled).toBe(true);
    expect(button("Use as source").disabled).toBe(false);
    const source = await sourceOf("photo-2", "IMG_0002.CR3");
    act(() => rig.setSetting(SOURCE_SETTING, source));
    expect(button("Match to source").disabled).toBe(false);
    expect(button("Match to source").title).toContain("IMG_0002.CR3");
  });

  it("shows the colour source's clusters until the photo is matched", async () => {
    const { rig, view } = setup();
    const source = await sourceOf("photo-2", "IMG_0002.CR3", 2);
    act(() => rig.setSetting(SOURCE_SETTING, source));
    const strips = view.container.querySelectorAll("[data-field]");
    expect(strips[0].querySelectorAll("[data-swatch]")).toHaveLength(18);
  });

  // The colour source is the photo as it looks, its own Colour Mapping
  // included: a photo matched before gives the colours it shows.
  it("uses the photo, as it shows, as the colour source at its cluster count, without an undo step", async () => {
    const { rig, button } = setup({ [qualified("clusters")]: 4 });
    rig.frames.set("photo-1", sourceFrame);
    fireEvent.click(button("Use as source"));
    await waitFor(() => expect(store().getState().source).not.toBeNull());
    const want = await sourceOf("photo-1", "IMG_0001.CR3", 4);
    expect(store().getState().source).toEqual(want);
    expect(rig.settings.get(SOURCE_SETTING)).toEqual(want);
    expect(rig.commits).toEqual([]);
    expect(rig.captures).toEqual([{ point: "pre-output", space: { encoding: "linear", primaries: "rec709" }, maxEdge: 640 }]);
  });

  it("holds both buttons while it analyses", async () => {
    const { rig, button } = setup();
    rig.frames.set("photo-1", sourceFrame);
    fireEvent.click(button("Use as source"));
    expect(button("Analyzing…").disabled).toBe(true);
    expect(button("Match to source").disabled).toBe(true);
    await waitFor(() => expect(store().getState().busy).toBeNull());
  });

  it("drops an analysis of a photo left while it was captured", async () => {
    const { rig, button } = setup();
    rig.frames.set("photo-1", sourceFrame);
    rig.beforeAnswer = () => rig.open("photo-2");
    fireEvent.click(button("Use as source"));
    await waitFor(() => expect(store().getState().busy).toBeNull());
    expect(store().getState().source).toBeNull();
  });

  it("matches while off, from what the panel shows then, ending with the transfer on in one undo step", async () => {
    const { rig, button, edit } = setup({ [qualified("on")]: false }, ColourMappingOff);
    const source = await sourceOf("photo-2", "IMG_0002.CR3");
    act(() => rig.setSetting(SOURCE_SETTING, source));
    rig.frames.set("photo-1", targetFrame);
    fireEvent.click(button("Match to source"));
    await waitFor(() => expect(rig.commits).toEqual(["Colour Mapping: match to source"]));
    expect(edit().on).toBe(true);
    expect(rig.details).toEqual(["IMG_0002.CR3 · 3 clusters"]);
  });

  it("matches the photo to the source as one undo step, its histogram in the photo's data", async () => {
    const { rig, button, edit } = setup({ [qualified("dominance")]: 40 });
    const source = await sourceOf("photo-2", "IMG_0002.CR3");
    act(() => rig.setSetting(SOURCE_SETTING, source));
    rig.frames.set("photo-1", targetFrame);
    fireEvent.click(button("Match to source"));
    await waitFor(() => expect(rig.commits).toEqual(["Colour Mapping: match to source"]));
    // The target is what the stage receives: the photo with its own transfer off.
    expect(rig.captures.map((c) => c.paramBag)).toEqual([ANALYSIS_BAG]);
    const target = await analyseFrame(targetFrame, 3);
    const want = matchPatch({ ...DEFAULT_SETTINGS, dominance: 40 }, source, target.clusters);
    for (const [key, value] of Object.entries(want)) expect(rig.develop().paramBag[key]).toEqual(value);
    expect(edit()).toMatchObject({ on: true, dominance: 40, equalization: 50 });
    expect(rig.develop().paramBag[qualified("blDraws")]).toBe(GRID_DRAWS);
    expect(rig.photoData.get(`photo-1/${THIST_DATA}`)).toEqual(encodeTable(target.hist));
    expect(rig.dropped).toContainEqual([STAGE_ID, THIST, "photo-1"]);
    expect(rig.prepared).toEqual(
      expect.arrayContaining([
        [STAGE_ID, SIHIST, rig.develop().paramBag[qualified(SIHIST)]],
        [STAGE_ID, THIST, "photo-1"],
      ]),
    );
  });

  it("writes nothing when the photo can't be read", async () => {
    const { rig, button } = setup();
    act(() => rig.setSetting(SOURCE_SETTING, { photoId: "x", name: "x", n: 1, clusters: { mean: [0, 0], sd: [1, 1], weight: [1] }, hist: "" }));
    expect(store().getState().source).toBeNull();
    const source = await sourceOf("photo-2", "IMG_0002.CR3");
    act(() => rig.setSetting(SOURCE_SETTING, source));
    rig.frames.set("photo-1", null);
    fireEvent.click(button("Match to source"));
    await waitFor(() => expect(store().getState().busy).toBeNull());
    expect(rig.commits).toEqual([]);
    expect(rig.photoData.size).toBe(0);
  });

  it("resets the source and the target and switches off when the cluster count changes", () => {
    const { rig, slider } = setup({ [qualified("on")]: true, [qualified("sWeight")]: [0.5, 0.5, 0, 0, 0] });
    act(() => slider("Clusters").onChange(4));
    act(() => slider("Clusters").onChange(5.2));
    act(() => slider("Clusters").onCommit?.());
    expect(rig.develop().paramBag).toMatchObject(clustersPatch(5));
    expect(rig.commits).toEqual(["Colour Mapping: clusters"]);
    expect(rig.details).toEqual(["Clusters 5 · transfer off"]);
    expect(readEdit(rig.develop().paramBag).source.weight).toEqual(new Array(MAXN).fill(0));
  });

  // The new count switches the transfer off, and core then shows the panel's
  // off content in place of the sliders, so it is written when the gesture ends.
  it("keeps the Clusters slider under the pointer until its gesture ends, then writes the new count", () => {
    const { rig, slider } = setup({ [qualified("on")]: true, [qualified("sWeight")]: [0.5, 0.5, 0, 0, 0] });
    act(() => slider("Clusters").onChange(5));
    expect(slider("Clusters").value).toBe(5);
    expect(readEdit(rig.develop().paramBag)).toMatchObject({ on: true, clusters: 3 });
    act(() => slider("Clusters").onCommit?.());
    expect(readEdit(rig.develop().paramBag)).toMatchObject({ on: false, clusters: 5 });
    expect(rig.commits).toEqual(["Colour Mapping: clusters"]);
  });

  it("makes no step for a Clusters gesture that ends where it began", () => {
    const { rig, slider } = setup();
    act(() => slider("Clusters").onChange(3));
    act(() => slider("Clusters").onCommit?.());
    expect(rig.commits).toEqual([]);
  });

  it("switches the transfer on with dominance or equalization, one undo step a drag", () => {
    const { rig, slider, edit } = setup();
    act(() => slider("Dominance").onChange(30));
    act(() => slider("Dominance").onChange(35));
    act(() => slider("Dominance").onCommit?.());
    expect(edit()).toMatchObject({ on: true, dominance: 35 });
    act(() => slider("Equalization").onChange(0));
    act(() => slider("Equalization").onCommit?.());
    expect(edit().equalization).toBe(0);
    expect(rig.commits).toEqual(["Colour Mapping: dominance", "Colour Mapping: equalization"]);
    expect(rig.details).toEqual([undefined, undefined]);
  });

  it("says in the step when a slider switched the transfer on", () => {
    const { rig, slider } = setup({ [qualified("on")]: false });
    act(() => slider("Dominance").onChange(35));
    act(() => slider("Dominance").onChange(40));
    act(() => slider("Dominance").onCommit?.());
    expect(rig.details).toEqual(["Dominance 40 · transfer on"]);
  });

  it("shows a value off the slider's step on it", () => {
    const { rig, view } = setup({ [qualified("dominance")]: 50.37, [qualified("equalization")]: 49.6 });
    expect(rig.sliders(view.container).map((s) => s.value)).toEqual([3, 50, 50]);
  });

  it("writes a typed value on the slider's step", () => {
    const { rig, slider } = setup();
    act(() => slider("Dominance").onChange(50.37));
    act(() => slider("Equalization").onChange(20.6));
    const bag = rig.develop().paramBag;
    expect([bag[qualified("dominance")], bag[qualified("equalization")]]).toEqual([50, 21]);
  });

  it("smooths only while equalizing", async () => {
    const source = await sourceOf("photo-2", "IMG_0002.CR3");
    const target = await analyseFrame(targetFrame, 3);
    const { rig, slider } = setup(matchPatch(DEFAULT_SETTINGS, source, target.clusters));
    act(() => slider("Equalization").onChange(0));
    expect(rig.develop().paramBag[qualified("blDraws")]).toBe(0);
    act(() => slider("Equalization").onChange(20));
    expect(rig.develop().paramBag[qualified("blDraws")]).toBe(GRID_DRAWS);
  });

  it("shows only the source and match buttons while it is off, inset as the panel is", () => {
    const { rig, view } = setup({ [qualified("on")]: false }, ColourMappingOff);
    expect(rig.sliders(view.container)).toEqual([]);
    expect(view.getAllByRole("button").map((b) => b.textContent)).toEqual(["Use as source", "Match to source"]);
    expect(view.container.querySelectorAll("[data-field]")).toHaveLength(0);
    expect((view.container.firstElementChild as HTMLElement).style.padding).toBe("12px");
  });

  it("resets to the defaults with nothing analysed, from the panel's header", async () => {
    const source = await sourceOf("photo-2", "IMG_0002.CR3");
    const { rig, edit } = setup({ ...matchPatch({ ...DEFAULT_SETTINGS, dominance: 10 }, source, source.clusters) });
    act(() => rig.panels[0].onReset?.());
    expect(edit()).toMatchObject(DEFAULT_SETTINGS);
    expect(edit().sourceHist).toBe("");
    expect(rig.commits).toEqual(["Colour Mapping: reset"]);
    expect(rig.details).toEqual(["Clusters 3 · Dominance 100 · Equalization 50 · transfer off"]);
  });
});
