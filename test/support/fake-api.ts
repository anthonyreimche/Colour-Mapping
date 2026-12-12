// A stand-in Safelight API for unit tests, over real React and zustand. It has
// only what this extension uses: reading any other member throws, naming it,
// so a test shows what to add here when the extension starts using more.
//
// The develop and catalogue stores are real zustand stores. Core's Slider is a
// stub that keeps the props it was last drawn with, so a test can drive a drag
// and its release. Frames for captures and headless renders come from the
// rig, and every write the extension makes to the host is recorded.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as React from "react";
import { create } from "zustand";
import type {
  BilateralGridOptions,
  BroadcastMessage,
  ButtonProps,
  CatalogPhoto,
  DevelopParams,
  EditState,
  FieldProps,
  FloatFrame,
  GridMenuItemContribution,
  LiveFloatCaptureOptions,
  FloatCaptureOptions,
  NoticeOptions,
  PanelContribution,
  ProcessingStageContribution,
  RowProps,
  StagePass,
  SafelightAPI,
  SliderProps,
  StackProps,
  StageTextureData,
  ToggleProps,
} from "../../src/safelight";
import { EXT_ID } from "../../src/params";

type Bag = Record<string, unknown>;
type Provider = (variant: string, signal: AbortSignal, bag: Readonly<Bag>) => Promise<StageTextureData | null>;

export interface FakeDevelop {
  photoId: string | null;
  params: DevelopParams;
  paramBag: Bag;
  setDynParams(patch: Bag): void;
  commitEdit(label: string, options?: { detail?: string }): Promise<void>;
}

export interface Notice extends NoticeOptions {
  closed: boolean;
}

export interface Rig {
  api: SafelightAPI;
  panels: PanelContribution[];
  stages: ProcessingStageContribution[];
  menuItems: GridMenuItemContribution[];
  unregistered: string[];
  providers: Map<string, Provider | null>;
  dropped: [string, string, string | undefined][];
  prepared: [string, string, string][];
  /** Undo steps of the open photo, in order. */
  commits: string[];
  /** The detail each commit gave, by commit order; undefined where none. */
  details: (string | undefined)[];
  settings: Map<string, unknown>;
  photoData: Map<string, Uint8Array>;
  /** Every photo-data read, as photoId/key. */
  reads: string[];
  edits: Map<string, EditState>;
  applied: { photoId: string; patch: Bag; label: string }[];
  captures: LiveFloatCaptureOptions[];
  renders: { photoId: string; params: DevelopParams; options: FloatCaptureOptions }[];
  notices: Notice[];
  /** The frame a live capture returns, by open photo; headless renders, by id. */
  frames: Map<string, FloatFrame | null>;
  develop(): FakeDevelop;
  open(photoId: string | null, bag?: Bag): void;
  replace(bag: Bag): void;
  sliders(root: ParentNode): SliderProps[];
  /** Runs before a capture or render answers, as a photo switch during one would. */
  beforeAnswer: (() => void) | null;
  /** Runs on each dropStageTextureVariants, as core asks the live view's
   *  variant again at once with the bag it last drew. */
  onDrop: ((stageId: string, key: string, variant: string | undefined) => void) | null;
  /** A message on the app's channel between windows, to every listener. */
  broadcast(message: BroadcastMessage): void;
  setSetting(key: string, value: unknown): void;
  /** Another extension's write to a shared variable (registering it if new). */
  setVariable(name: string, value: unknown): void;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** A locale file's message: text, or one text per plural category. */
export type Message = string | ({ other: string } & Partial<Record<Intl.LDMLPluralRule, string>>);

type Values = Readonly<Record<string, string | number>>;

/** Picks the plural form by `count` and fills `{name}` placeholders, the way core does. */
function format(message: Message, values: Values | undefined, language: string): string {
  const count = values?.count;
  const text = typeof message === "string" ? message : typeof count === "number" ? (message[new Intl.PluralRules(language).select(count)] ?? message.other) : message.other;
  return text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));
}

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "locales");

/** A locale file of the extension's, by its language code. */
export const locale = (code: string): Record<string, Message> => JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));

export const PARAMS = { exposure: 0 } as unknown as DevelopParams;

/** What the fake's bilateralGridDraws answers, as core does at σs 50, σr 8. */
export const GRID_DRAWS = 55;

/** Core's bilateral grid pass, as the fake builds it: the options it was
 *  given, kept on the pass so a test can read them back. */
export interface FakeGridPass extends StagePass {
  grid: BilateralGridOptions;
}

export const passes = {
  bilateralGrid: (o: BilateralGridOptions): FakeGridPass => ({
    glsl: "c = slGridSliceAt();",
    helpers: o.helpers ?? "",
    channels: 4,
    region: "return slGridRegion();",
    iterations: o.iterations,
    ...(o.uniforms ? { uniforms: o.uniforms } : {}),
    grid: o,
  }),
  bilateralGridDraws: (sigmaSpatial: number, sigmaRange: number): number => {
    if (sigmaSpatial !== 50 || sigmaRange !== 8) throw new Error(`the fake knows core's draws only at σs 50, σr 8, not ${sigmaSpatial}, ${sigmaRange}`);
    return GRID_DRAWS;
  },
};

/** In English the extension shows its keys, but for the plural forms en.json gives. */
export function fakeApi(
  photos: Partial<CatalogPhoto>[] = [{ id: "photo-1", filename: "IMG_0001.CR3" }],
  { language = "en", messages = language === "en" ? locale("en") : {} }: { language?: string; messages?: Record<string, Message> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Values): string => {
    asked.add(key);
    return format(messages[key] ?? key, values, language);
  };
  const panels: PanelContribution[] = [];
  const stages: ProcessingStageContribution[] = [];
  const menuItems: GridMenuItemContribution[] = [];
  const unregistered: string[] = [];
  const providers = new Map<string, Provider | null>();
  const dropped: [string, string, string | undefined][] = [];
  const prepared: [string, string, string][] = [];
  const commits: string[] = [];
  const details: (string | undefined)[] = [];
  const settings = new Map<string, unknown>();
  const settingWatchers = new Set<(key: string, value: unknown) => void>();
  const photoData = new Map<string, Uint8Array>();
  const reads: string[] = [];
  const edits = new Map<string, EditState>();
  const applied: Rig["applied"] = [];
  const captures: LiveFloatCaptureOptions[] = [];
  const renders: Rig["renders"] = [];
  const notices: Notice[] = [];
  const frames = new Map<string, FloatFrame | null>();
  const sliderProps = new Map<number, SliderProps>();
  const variables = new Map<string, unknown>();
  const variableWatchers = new Map<string, Set<(snapshot: { name: string; value: unknown }) => void>>();
  const broadcastWatchers = new Set<(message: BroadcastMessage) => void>();
  let nextSlider = 0;

  const develop = create<FakeDevelop>()((set) => ({
    photoId: photos[0]?.id ?? null,
    params: PARAMS,
    paramBag: {},
    setDynParams: (patch) => set((s) => ({ paramBag: { ...s.paramBag, ...patch } })),
    commitEdit: async (label, options) => {
      commits.push(label);
      details.push(options?.detail);
    },
  }));
  const catalog = create<{ photos: Partial<CatalogPhoto>[] }>()(() => ({ photos }));

  function Slider(props: SliderProps) {
    const id = React.useRef(nextSlider++).current;
    sliderProps.set(id, props);
    return React.createElement("div", { "data-slider": id, title: props.title }, `${props.label} ${props.value}`);
  }

  const e = React.createElement;
  const tokens = new Proxy({}, { get: (_t, k) => `var(--${String(k)})` });
  const ui = {
    Button: ({ active, variant: _variant, size: _size, full: _full, ...rest }: ButtonProps) =>
      e("button", { type: "button", "aria-pressed": active === true, ...rest }),
    Field: ({ label, children }: FieldProps) => e("div", { "data-field": "" }, e("span", null, label), children),
    Row: ({ children, style, wrap }: RowProps) => e("div", { style: { flexWrap: wrap ? "wrap" : undefined, ...style } }, children),
    Stack: ({ children, style }: StackProps) => e("div", { style }, children),
    Toggle: (props: ToggleProps) =>
      e(
        "label",
        { title: props.title },
        props.label,
        e("input", { type: "checkbox", checked: props.checked, onChange: (ev: React.ChangeEvent<HTMLInputElement>) => props.onChange(ev.target.checked) }),
      ),
    notify: (notice: string | NoticeOptions) => {
      const n: Notice = { ...(typeof notice === "string" ? { message: notice } : notice), closed: false };
      notices.push(n);
      return { update: (next: Partial<NoticeOptions>) => Object.assign(n, next), close: () => void (n.closed = true) };
    },
    tokens,
  };

  const rig: Rig = {
    api: undefined as unknown as SafelightAPI,
    panels,
    stages,
    menuItems,
    unregistered,
    providers,
    dropped,
    prepared,
    commits,
    details,
    settings,
    photoData,
    reads,
    edits,
    applied,
    captures,
    renders,
    notices,
    frames,
    beforeAnswer: null,
    onDrop: null,
    asked,
    broadcast: (message) => {
      for (const watch of broadcastWatchers) watch(message);
    },
    develop: () => develop.getState(),
    open: (photoId, bag = {}) => develop.setState({ photoId, paramBag: { ...bag } }),
    replace: (bag) => develop.setState({ paramBag: { ...bag } }),
    sliders: (root) =>
      [...root.querySelectorAll("[data-slider]")].map((el) => {
        const props = sliderProps.get(Number(el.getAttribute("data-slider")));
        if (!props) throw new Error("a slider without props");
        return props;
      }),
    setVariable: (name, value) => {
      variables.set(name, value);
      for (const watch of variableWatchers.get(name) ?? []) watch({ name, value });
    },
    setSetting: (key, value) => {
      settings.set(key, value);
      for (const watch of settingWatchers) watch(key, value);
    },
  };

  const answer = async (frame: FloatFrame | null | undefined): Promise<FloatFrame | null> => {
    await Promise.resolve();
    rig.beforeAnswer?.();
    return frame ?? null;
  };

  const members = {
    version: 1,
    extensionId: EXT_ID,
    react: React,
    registerPanel: (c: PanelContribution) => void panels.push(c),
    registerProcessingStage: (c: ProcessingStageContribution) => void stages.push(c),
    unregisterProcessingStage: (id: string) => void unregistered.push(id),
    registerGridMenuItem: (c: GridMenuItemContribution) => void menuItems.push(c),
    setStageTextureProvider: (stageId: string, key: string, provide: Provider | null) => void providers.set(`${stageId}/${key}`, provide),
    dropStageTextureVariants: (stageId: string, key: string, variant?: string) => {
      dropped.push([stageId, key, variant]);
      rig.onDrop?.(stageId, key, variant);
    },
    prepareStageTextureVariant: async (stageId: string, key: string, variant: string) => void prepared.push([stageId, key, variant]),
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    components: { Slider },
    settings: {
      get: <T>(key: string, fallback: T): T => (settings.has(key) ? (settings.get(key) as T) : fallback),
      set: (key: string, value: unknown) => rig.setSetting(key, value),
      onChange: (watch: (key: string, value: unknown) => void) => {
        settingWatchers.add(watch);
        return () => void settingWatchers.delete(watch);
      },
    },
    develop: {
      captureFloatFrame: (_params: DevelopParams, options: LiveFloatCaptureOptions) => {
        captures.push(options);
        return answer(frames.get(develop.getState().photoId ?? ""));
      },
      renderPhotoFloatFrame: (photoId: string, params: DevelopParams, options: FloatCaptureOptions) => {
        renders.push({ photoId, params, options });
        return answer(frames.get(photoId));
      },
      putPhotoData: (key: string, data: Uint8Array | null, photoId?: string) => {
        const id = photoId ?? develop.getState().photoId;
        if (data) photoData.set(`${id}/${key}`, data);
        else photoData.delete(`${id}/${key}`);
      },
      getPhotoData: async (key: string, photoId?: string) => {
        const at = `${photoId ?? develop.getState().photoId}/${key}`;
        reads.push(at);
        return photoData.get(at) ?? null;
      },
      normalizeParams: (p: Partial<DevelopParams> | undefined) => ({ ...PARAMS, ...p }) as DevelopParams,
      passes,
    },
    catalog: {
      getEditState: async (photoId: string) => edits.get(photoId) ?? null,
      applyBagPatch: async (photoId: string, patch: Bag, label: string) => {
        applied.push({ photoId, patch, label });
        return true;
      },
    },
    ui,
    events: {
      onBroadcast: (watch: (message: BroadcastMessage) => void) => {
        broadcastWatchers.add(watch);
        return () => void broadcastWatchers.delete(watch);
      },
    },
    variables: {
      subscribe: (name: string, watch: (snapshot: { name: string; value: unknown }) => void) => {
        const held = variableWatchers.get(name) ?? new Set();
        held.add(watch);
        variableWatchers.set(name, held);
        if (variables.has(name)) watch({ name, value: variables.get(name) });
        return () => void held.delete(watch);
      },
    },
    stores: { create, useDevelopStore: develop, useCatalogStore: catalog },
  };

  // The fake implements only what the extension reads; the strict proxy
  // throws, naming the member, on anything else.
  rig.api = strict(members, "api") as unknown as SafelightAPI;
  return rig;
}

/** Wraps a plain object so reading a member it lacks throws, naming the member. */
function strict<T extends object>(target: T, path: string): T {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol" || key === "then" || key === "toJSON") return Reflect.get(obj, key, receiver);
      if (!(key in obj)) throw new Error(`The fake API has no ${path}.${key}. Add it to test/support/fake-api.ts.`);
      const value: unknown = Reflect.get(obj, key, receiver);
      const isPlainObject = typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
      return isPlainObject && key !== "react" && key !== "tokens" ? strict(value, `${path}.${key}`) : value;
    },
  });
}
