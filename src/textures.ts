// The stage's two tables as textures, made on demand. The source's inverse
// histogram is filed under a variant named by its content: a frame's bag names
// it, and the table comes from that bag's sourceHist (or from a table this
// session already holds). A different source is a different name, so it is
// never stale.
//
// The target's cumulative histogram is per photo, under the photo's id, and
// belongs to the match whose key (tKey) the photo's edit holds. It is held in
// memory once analyzed or read, else read from the photo's data, but only
// when the asking frame's edit or the open photo's holds a target: a photo
// never matched has no data, and the host logs every missing file. A virtual
// copy has no data of its own until it is matched; it takes the data of the
// photo of the same file whose edit stands on the copy's match.
//
// Core holds what a variant was made as, none included, until it is dropped.
// So the variant is dropped whenever a photo's edit comes to hold a target
// under another key than the one it was made for: an undo back to a match,
// and another window's match, which writes the data there and reaches this
// window only as an edit.

import { decodeTable, decodeTableText, tableTexture, tableVariant } from "./encoding";
import { ANALYSIS_VARIANT, SIHIST, SOURCE_HIST_KEY, STAGE_ID, THIST, THIST_DATA, holdsTarget, qualified, readEdit, standingStep } from "./params";
import type { SafelightAPI, StageTextureData } from "./safelight";

type TextureHost = Pick<SafelightAPI, "setStageTextureProvider" | "dropStageTextureVariants"> & {
  develop: Pick<SafelightAPI["develop"], "getPhotoData" | "putPhotoData">;
  catalog: Pick<SafelightAPI["catalog"], "getEditState">;
  stores: Pick<SafelightAPI["stores"], "useDevelopStore" | "useCatalogStore">;
};

type Bag = Readonly<Record<string, unknown>>;

/** A photo's target histogram, and the key of the match it belongs to. */
interface Target {
  key: number;
  table: Int32Array;
}

export class Tables {
  private readonly sources = new Map<string, Int32Array>();
  private readonly targets = new Map<string, Target>();
  /** For each photo whose variant the host holds: the key of the match it was
   *  made for, or null when it was made empty for an edit with no target. */
  private readonly made = new Map<string, number | null>();
  private version = 1;

  constructor(private readonly host: TextureHost) {}

  register(): void {
    this.host.setStageTextureProvider(STAGE_ID, SIHIST, (variant, _signal, bag) => this.source(variant, bag));
    this.host.setStageTextureProvider(STAGE_ID, THIST, (variant, _signal, bag) => this.target(variant, bag));
  }

  unregister(): void {
    this.host.setStageTextureProvider(STAGE_ID, SIHIST, null);
    this.host.setStageTextureProvider(STAGE_ID, THIST, null);
  }

  /** Holds a source table by its text; its variant name. */
  rememberSource(text: string): string {
    const variant = tableVariant(text);
    const table = decodeTableText(text);
    if (table) this.sources.set(variant, table);
    return variant;
  }

  /** A photo's new target histogram, of the match with key `key`: frames of
   *  it ask for it again. */
  setTarget(photoId: string, hist: Int32Array, key: number): void {
    this.targets.set(photoId, { key, table: hist });
    this.made.delete(photoId);
    this.host.dropStageTextureVariants(STAGE_ID, THIST, photoId);
  }

  private texture(table: Int32Array): StageTextureData {
    return tableTexture(table, this.version++);
  }

  /** A bag photo `photoId` now stands on: in this window's Develop, or from
   *  another window's write. One holding a target of another match than its
   *  variant was made for has the variant asked for again. */
  noteBag(photoId: string, bag: Bag): void {
    if (!this.made.has(photoId) || !holdsTarget(bag)) return;
    const key = readEdit(bag).targetKey;
    if (this.made.get(photoId) === key) return;
    this.made.delete(photoId);
    if (this.targets.get(photoId)?.key !== key) this.targets.delete(photoId);
    this.host.dropStageTextureVariants(STAGE_ID, THIST, photoId);
  }

  async source(variant: string, bag?: Bag): Promise<StageTextureData | null> {
    if (variant === ANALYSIS_VARIANT) return null;
    let table = this.sources.get(variant);
    if (!table) {
      const text = bag?.[qualified(SOURCE_HIST_KEY)];
      if (typeof text !== "string" || tableVariant(text) !== variant) return null;
      table = decodeTableText(text) ?? undefined;
      if (!table) return null;
      this.sources.set(variant, table);
    }
    return this.texture(table);
  }

  async target(photoId: string, bag: Bag): Promise<StageTextureData | null> {
    if (photoId === ANALYSIS_VARIANT) return null;
    const key = this.wantedKey(photoId, bag);
    const held = this.targets.get(photoId);
    if (held && (key === null || held.key === key)) {
      this.made.set(photoId, held.key);
      return this.texture(held.table);
    }
    if (key === null) {
      this.made.set(photoId, null);
      return null;
    }
    const read = await this.read(photoId, key);
    // A match while the read was out wins over what was stored before it.
    const matched = this.targets.get(photoId);
    const target = matched && matched !== held ? matched : read && { key, table: read };
    this.made.set(photoId, target ? target.key : key);
    if (!target) return null;
    this.targets.set(photoId, target);
    return this.texture(target.table);
  }

  /** The key of the match a frame of the photo draws with, or null when
   *  neither the asking frame's edit nor the open photo's holds a target.
   *  Core asks again for a dropped variant with the bag its live view last
   *  drew, which an undo has already left behind. */
  private wantedKey(photoId: string, bag: Bag): number | null {
    if (holdsTarget(bag)) return readEdit(bag).targetKey;
    const open = this.host.stores.useDevelopStore.getState();
    return open.photoId === photoId && holdsTarget(open.paramBag) ? readEdit(open.paramBag).targetKey : null;
  }

  private async read(photoId: string, key: number): Promise<Int32Array | null> {
    const own = await this.host.develop.getPhotoData(THIST_DATA, photoId);
    if (own) return decodeTable(own);
    for (const sibling of this.sameFile(photoId)) {
      const bag = await this.standingBag(sibling);
      if (!holdsTarget(bag) || readEdit(bag).targetKey !== key) continue;
      const bytes = await this.host.develop.getPhotoData(THIST_DATA, sibling);
      const table = bytes && decodeTable(bytes);
      if (!bytes || !table) continue;
      this.host.develop.putPhotoData(THIST_DATA, bytes, photoId);
      return table;
    }
    return null;
  }

  /** The other photos of a virtual copy's file: its master, then its other copies. */
  private sameFile(photoId: string): string[] {
    const photos = this.host.stores.useCatalogStore.getState().photos;
    const master = photos.find((p) => p.id === photoId)?.copyOf;
    if (!master) return [];
    return [master, ...photos.filter((p) => p.copyOf === master && p.id !== photoId).map((p) => p.id)];
  }

  private async standingBag(photoId: string): Promise<Bag> {
    const open = this.host.stores.useDevelopStore.getState();
    if (open.photoId === photoId) return open.paramBag;
    return standingStep(await this.host.catalog.getEditState(photoId))?.paramBag ?? {};
  }
}
