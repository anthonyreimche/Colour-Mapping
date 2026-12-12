// Colour Mapping in the interface's language (Safelight 3.2.11, #326). Its text
// is keyed by the English: the panel, its tooltips and the Library match's
// notices read it through api.i18n, and what it registers (the panel's title)
// Safelight translates under the same key. The grid menu's label is a
// function, so it translates itself. Every locale file translates every key
// the extension shows; en.json holds only the English plural forms. Undo's
// step names stay in English, because they are saved with the edit.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { analyseFrame, asSource } from "../src/analysis";
import { activate, deactivate } from "../src/index";
import { ColourMappingOff, ColourMappingPanel } from "../src/Panel";
import { qualified } from "../src/params";
import { React } from "../src/rt";
import type { CatalogPhoto } from "../src/safelight";
import { SOURCE_SETTING, store, type AppSource } from "../src/store";
import { MATCH_LABEL, REFERENCE_VARIABLE, matchPhotos } from "../src/workflow";
import { fakeApi, locale, type Message } from "./support/fake-api";
import { SOURCE_IMAGE, TARGET_IMAGE, referenceFrame } from "./support/frames";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = join(ROOT, "locales");
const TRANSLATIONS = manifest.languages.available.filter((code) => code !== "en");

const placeholders = (message: Message) => {
  const texts = typeof message === "string" ? [message] : Object.values(message).filter((t) => t !== undefined);
  return [...new Set(texts.flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();
};

/** Every literal key in the source, so a notice no render below reaches (an
 *  analysis that fails) is still checked. */
function sourceKeys(): string[] {
  const dir = join(ROOT, "src");
  return readdirSync(dir)
    .filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".d.ts"))
    .flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\bt\(("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string));
}

const EXIF = { colorTemperature: 5000 } as CatalogPhoto["exif"];

const source = async (): Promise<AppSource> => ({
  ...asSource(3, await analyseFrame(referenceFrame(SOURCE_IMAGE), 3)),
  photoId: "elsewhere",
  name: "SOURCE.CR3",
});

afterEach(() => {
  cleanup();
  deactivate();
});

/** Every key Colour Mapping shows: what it registers, and what its panel and
 *  its off body ask for in every state they have. */
async function shownKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name]);
  const rig = fakeApi([
    { id: "photo-1", filename: "IMG_0001.CR3" },
    { id: "photo-2", filename: "IMG_0002.CR3" },
  ]);
  rig.open("photo-1", { [qualified("on")]: true });
  activate(rig.api);
  for (const p of rig.panels) keys.add(p.title);
  for (const m of rig.menuItems) {
    if (typeof m.label === "string") keys.add(m.label);
    else {
      m.label(["a"]);
      m.label(["a", "b"]);
    }
  }
  render(<ColourMappingPanel />);
  render(<ColourMappingOff />);
  const src = await source();
  act(() => rig.setSetting(SOURCE_SETTING, src));
  act(() => rig.setVariable(REFERENCE_VARIABLE, { photoId: "photo-2", name: "IMG_0002.CR3" }));
  act(() => store().getState().setBusy("source"));
  act(() => store().getState().setBusy("match"));
  act(() => store().getState().setBusy(null));
  for (const k of rig.asked) keys.add(k);
  for (const k of sourceKeys()) keys.add(k);
  return keys;
}

describe("Colour Mapping in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const keys = [...(await shownKeys())].sort();
    for (const code of TRANSLATIONS) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
    const en = locale("en");
    expect(Object.keys(en).filter((k) => !keys.includes(k)), "en has unused").toEqual([]);
    for (const [k, message] of Object.entries(en)) {
      expect(typeof message, `en ${k} is a plural message`).toBe("object");
      expect(placeholders(message), `en ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the panel in the language in use", () => {
    const fr = locale("fr");
    const rig = fakeApi(undefined, { language: "fr", messages: fr });
    activate(rig.api);
    const view = render(<ColourMappingPanel />);
    expect([...view.container.querySelectorAll("[data-field] > span")].map((el) => el.textContent)).toEqual([fr["Source Clusters"], fr["Target Clusters"]]);
    expect(view.getAllByRole("button").map((b) => b.textContent)).toEqual([fr["Use as source"], fr["Match to source"]]);
    expect(rig.sliders(view.container).map((s) => s.label)).toEqual([fr.Clusters, fr.Dominance, fr.Equalization]);
    expect(rig.menuItems[0].label).toBeTypeOf("function");
    const label = rig.menuItems[0].label as (ids: readonly string[]) => string;
    expect(label(["a", "b", "c"])).toBe("Adapter à la source de couleur (3)");
  });

  it("counts the Library match in the language in use, and keeps Undo's step names in English", async () => {
    const de = locale("de");
    const rig = fakeApi(
      [
        { id: "open", filename: "OPEN.CR3" },
        { id: "fresh", filename: "FRESH.CR3", exif: EXIF },
        { id: "broken", filename: "BROKEN.CR3", exif: EXIF },
      ],
      { language: "de", messages: de },
    );
    rig.open("open");
    activate(rig.api);
    rig.setSetting(SOURCE_SETTING, await source());
    rig.frames.set("open", referenceFrame(TARGET_IMAGE));
    rig.frames.set("fresh", referenceFrame(TARGET_IMAGE));
    rig.frames.set("broken", null);
    await matchPhotos(["open", "fresh"]);
    expect(rig.notices[0].message).toBe("2 Fotos an SOURCE.CR3 angeglichen");
    expect(rig.commits).toEqual([MATCH_LABEL]);
    expect(rig.applied.map((a) => a.label)).toEqual([MATCH_LABEL]);
    await matchPhotos(["broken"]);
    expect(rig.notices[1].message).toBe("0 Fotos angeglichen; 1 Foto konnte nicht gelesen werden");
  });

  it("counts one photo in English with its singular form", async () => {
    const rig = fakeApi([{ id: "fresh", filename: "FRESH.CR3", exif: EXIF }]);
    rig.open(null);
    activate(rig.api);
    rig.setSetting(SOURCE_SETTING, await source());
    rig.frames.set("fresh", referenceFrame(TARGET_IMAGE));
    await matchPhotos(["fresh"]);
    expect(rig.notices[0].message).toBe("Matched 1 photo to SOURCE.CR3");
  });
});
