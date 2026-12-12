// The panel, in the order of the module it ports: the source's and the
// target's clusters as darktable draws them, the two buttons, then Clusters,
// Dominance and Equalization. Its on/off is core's, in the
// panel's header; while the transfer is off, core shows the match buttons
// alone (ColourMappingOff), so a match can still switch it on. A drag writes
// live and commits on release, so one gesture is one undo step. Moving
// dominance or equalization switches the transfer on, as darktable does when a
// module's parameter changes; a new cluster count clears both sides and
// switches it off, as darktable's does, once the slider's gesture ends.

import { labToCss } from "./lab";
import { DEFAULT_SETTINGS, RANGES, noClusters, snapTo, type Clusters, type NumericSetting } from "./model";
import { LABELS, TITLE, clustersPatch, readEdit, resetPatch, settingsPatch, usableTarget, type Edit } from "./params";
import { React, api } from "./rt";
import { store } from "./store";
import { matchToReference, matchToSource, setAsSource } from "./workflow";

const TIPS: Readonly<Record<NumericSetting, string>> = {
  clusters: "Number of clusters to find in the photo. Changing it resets all clusters",
  dominance: "How clusters are paired. Low values: by colour proximity, high values: by colour dominance",
  equalization: "Level of histogram equalization: how far the photo's tones move toward the source's",
};

/** A button that shares its row while both fit, else takes a row of its own,
 *  its label never wrapping. */
const ROW_BUTTON = { flex: "1 1 0px", minWidth: "max-content", whiteSpace: "nowrap" } as const;

const SOURCE_TIP = "The colour source's clusters: each block is one cluster, its average colour in the centre and its spread around it";
const TARGET_TIP = "This photo's clusters, as the last match found them";

const NONE: Clusters = noClusters();

/** The lightness darktable draws the clusters at. */
const SWATCH_L = 53.390011;

/** A cluster strip as darktable draws it: a 3 × 3 block per cluster, the
 *  mean in the centre and one standard deviation of a* across, of b* down. */
export function Swatches({ clusters, n, title }: { clusters: Clusters; n: number; title: string }) {
  const { tokens } = api.ui;
  const blocks = [];
  for (let k = 0; k < n; k++) {
    const cells = [];
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const a = clusters.mean[2 * k] + i * clusters.sd[2 * k];
        const b = clusters.mean[2 * k + 1] + j * clusters.sd[2 * k + 1];
        cells.push(<div key={`${i},${j}`} data-swatch="" style={{ background: labToCss([SWATCH_L, a, b]) }} />);
      }
    }
    blocks.push(
      <div key={k} style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gridTemplateRows: "repeat(3, 1fr)", gap: 1 }}>
        {cells}
      </div>,
    );
  }
  return (
    <div title={title} style={{ display: "flex", gap: 2, padding: 4, aspectRatio: "3 / 1", background: tokens.surface2, borderRadius: 4 }}>
      {blocks}
    </div>
  );
}

const develop = () => api.stores.useDevelopStore.getState();

function write(next: Edit, keys: readonly ("on" | NumericSetting)[]): void {
  develop().setDynParams(settingsPatch(next, keys));
}

const commit = (what: string, detail?: string) => void develop().commitEdit(`${TITLE}: ${what}`, detail === undefined ? undefined : { detail });

/** "Use as source", "Match to source" and, for another photo picked as the
 *  reference, "Match to reference": the panel's own and, while the transfer is
 *  off, all it shows. */
function SourceButtons() {
  const { Button, Row } = api.ui;
  const photoId = api.stores.useDevelopStore((s) => s.photoId);
  const source = store()((s) => s.source);
  const busy = store()((s) => s.busy);
  const reference = store()((s) => s.reference);
  const t = api.i18n.useT();
  const matchTip = source ? t("Analyze this photo and match its colours to {name}", { name: source.name }) : t("Use a photo as the colour source first");
  return (
    <>
      <Row gap={6} wrap>
        <Button
          size="sm"
          style={ROW_BUTTON}
          disabled={!photoId || busy !== null}
          title={t("Analyze this photo as the colour source")}
          onClick={() => void setAsSource()}
        >
          {busy === "source" ? t("Analyzing…") : t("Use as source")}
        </Button>
        <Button size="sm" style={ROW_BUTTON} disabled={!photoId || !source || busy !== null} title={matchTip} onClick={() => void matchToSource()}>
          {busy === "match" ? t("Analyzing…") : t("Match to source")}
        </Button>
      </Row>
      {reference && photoId && reference.photoId !== photoId && (
        <Button
          size="sm"
          full
          disabled={busy !== null}
          title={t("Use {name} as the colour source and match this photo to it", { name: reference.name })}
          onClick={() => void matchToReference()}
        >
          {t("Match to reference")}
        </Button>
      )}
    </>
  );
}

/** What the panel shows while the transfer is off (PanelContribution.switch.offBody). */
export function ColourMappingOff() {
  const { Stack } = api.ui;
  return (
    <Stack gap={6} style={{ padding: 12 }}>
      <SourceButtons />
    </Stack>
  );
}

export function ColourMappingPanel() {
  const { Slider } = api.components;
  const { Field, Stack } = api.ui;
  const bag = api.stores.useDevelopStore((s) => s.paramBag);
  const source = store()((s) => s.source);
  const t = api.i18n.useT();
  const [pendingClusters, setPendingClusters] = React.useState<number | null>(null);
  const e = readEdit(bag);
  const matched = e.source.weight.some((w) => w > 0);

  const switchedOn = React.useRef(false);

  const slider = (key: NumericSetting, onChange: (v: number) => void, onCommit: () => void = () => commit(LABELS[key].toLowerCase())) => {
    const range = RANGES[key];
    return (
      <Slider
        key={key}
        label={t(LABELS[key])}
        title={t(TIPS[key])}
        value={key === "clusters" && pendingClusters !== null ? pendingClusters : snapTo(key, e[key])}
        min={range.min}
        max={range.max}
        step={range.step}
        defaultValue={DEFAULT_SETTINGS[key]}
        onChange={onChange}
        onCommit={onCommit}
      />
    );
  };

  const setting = (key: "dominance" | "equalization") => (v: number) => {
    const now = readEdit(develop().paramBag);
    if (!now.on) switchedOn.current = true;
    write({ ...now, [key]: snapTo(key, v), on: true }, [key, "on"]);
  };

  // A new count switches the transfer off, and core then shows the off
  // content in place of this body, so it is written only once the gesture
  // ends rather than unmounting the slider under the pointer.
  const commitClusters = () => {
    const n = pendingClusters;
    setPendingClusters(null);
    if (n === null || n === readEdit(develop().paramBag).clusters) return;
    develop().setDynParams(clustersPatch(n));
    commit(LABELS.clusters.toLowerCase(), `${LABELS.clusters} ${n} · transfer off`);
  };

  return (
    <Stack gap={6} style={{ padding: 12 }}>
      <Field label={t("Source Clusters")}>
        <Swatches clusters={matched || !source ? e.source : source.clusters} n={matched || !source ? e.clusters : source.n} title={t(SOURCE_TIP)} />
      </Field>
      <Field label={t("Target Clusters")}>
        <Swatches clusters={usableTarget(e) ? e.target : NONE} n={e.clusters} title={t(TARGET_TIP)} />
      </Field>
      <SourceButtons />
      <Stack gap={2}>
        {slider("clusters", (v) => setPendingClusters(snapTo("clusters", v)), commitClusters)}
        {(["dominance", "equalization"] as const).map((key) =>
          slider(key, setting(key), () => {
            const started = switchedOn.current;
            switchedOn.current = false;
            commit(LABELS[key].toLowerCase(), started ? `${LABELS[key]} ${readEdit(develop().paramBag)[key]} · transfer on` : undefined);
          }),
        )}
      </Stack>
    </Stack>
  );
}

/** The panel header's reset: the defaults, nothing analyzed, off. */
export function resetColourMapping(): void {
  develop().setDynParams(resetPatch());
  const { clusters, dominance, equalization } = DEFAULT_SETTINGS;
  commit("reset", `${LABELS.clusters} ${clusters} · ${LABELS.dominance} ${dominance} · ${LABELS.equalization} ${equalization} · transfer off`);
}
