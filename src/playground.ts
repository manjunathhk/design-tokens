import { CONTRAST_PAIRS } from "./contrast.js";
import { banner } from "./css.js";
import {
  MENU_ICON,
  PAGE_SHARED_CSS,
  PAGE_SHARED_SCRIPT,
  codeBox,
  escapeHtml,
  favicon,
  groupBlock,
  modeTitle,
  themeControlsMarkup,
  tokenRules,
  tokenValue,
} from "./page-shared.js";
import {
  TIGHT_HEADROOM_KEYS,
  exportColorFiles,
  type ColorSources,
  type PrimitiveGroup,
  type SemanticColorEntry,
} from "./playground-data.js";
import type { ExampleGroup } from "./specimen-examples.js";
import { MODES, type Mode, type TokenSet } from "./tokens.js";

const ROLE_GROUPS: { id: string; label: string; tokens: readonly string[] }[] = [
  {
    id: "surfaces",
    label: "Surfaces & Text",
    tokens: ["bg", "bg-subtle", "surface", "text", "text-secondary", "text-muted"],
  },
  {
    id: "borders",
    label: "Borders & Grid",
    tokens: ["border", "border-strong", "border-control", "grid-line"],
  },
  {
    id: "accent",
    label: "Accent & Highlight",
    tokens: [
      "accent",
      "accent-hover",
      "on-accent",
      "accent-subtle",
      "highlight",
      "on-highlight",
      "focus-ring",
    ],
  },
  {
    id: "status",
    label: "Status",
    tokens: ["danger", "on-danger", "success", "warning", "info"],
  },
  {
    id: "overlays",
    label: "Overlays & Alpha",
    tokens: ["selected-row", "backdrop", "caption-bar"],
  },
];

function roleGroupFor(tokenName: string): string {
  return ROLE_GROUPS.find((group) => group.tokens.includes(tokenName))?.id ?? "other";
}

function editorModeCell(sources: ColorSources, mode: Mode, entry: SemanticColorEntry): string {
  const modeLabel = modeTitle(mode);
  const primLabel = sources.primitives.find((p) => p.ref === entry.ref)?.label ?? entry.hex;
  const alphaControl =
    entry.alpha !== undefined
      ? `<label class="alpha-field"><span>&alpha;</span><input type="number" class="alpha-input" min="0" max="1" step="0.01" value="${entry.alpha}" data-alpha-for="${mode}:${escapeHtml(entry.name)}" aria-label="${modeLabel} ${escapeHtml(entry.path)} alpha"></label>`
      : "";
  return `<div class="mode-control" data-mode-cell="${mode}" data-token-cell="${mode}:${escapeHtml(entry.name)}">
    <div class="control-head">
      <span class="mode-badge">${modeLabel}</span>
      <span class="custom-pill" data-custom-badge="${mode}:${escapeHtml(entry.name)}" hidden>Not approved by D47</span>
      <button type="button" class="reset-one" data-reset-one="${mode}:${escapeHtml(entry.name)}" title="Reset ${modeLabel} ${escapeHtml(entry.path)}" aria-label="Reset ${modeLabel} ${escapeHtml(entry.path)}" disabled>&#8634;</button>
    </div>
    <div class="control-inputs">
      <button type="button" class="picker-trigger" data-picker-trigger="${mode}:${escapeHtml(entry.name)}" aria-haspopup="dialog" aria-expanded="false" aria-label="${modeLabel} ${escapeHtml(entry.path)} palette picker">
        <span class="picker-swatch" data-chip="${mode}:${escapeHtml(entry.name)}" style="background:${escapeHtml(entry.resolvedValue)};"></span>
        <span class="picker-meta">
          <span class="picker-label" data-picker-label="${mode}:${escapeHtml(entry.name)}">${escapeHtml(primLabel)}</span>
          <code class="resolved-code" data-resolved="${mode}:${escapeHtml(entry.name)}">${escapeHtml(entry.resolvedValue)}</code>
        </span>
        <span class="picker-caret" aria-hidden="true">&#9662;</span>
      </button>
      <input type="color" class="hex-picker" value="${escapeHtml(entry.hex)}" data-color-input="${mode}:${escapeHtml(entry.name)}" title="Pick any colour (colour wheel)" aria-label="${modeLabel} ${escapeHtml(entry.path)} colour wheel">
      <input type="text" class="hex-text" value="${escapeHtml(entry.hex)}" maxlength="7" spellcheck="false" data-hex-input="${mode}:${escapeHtml(entry.name)}" aria-label="${modeLabel} ${escapeHtml(entry.path)} hex">
      ${alphaControl}
    </div>
  </div>`;
}

function renderScaleGroups(groups: PrimitiveGroup[], sourceTag: "approved" | "tailwind"): string {
  return groups
    .map(
      (
        group,
      ) => `<div class="popover-group" data-scale-name="${escapeHtml(group.label.toLowerCase())}">
        <div class="popover-group-label">${escapeHtml(group.label)}</div>
        <div class="popover-tiles">${group.colors
          .map((color) => {
            const step = color.label.includes(".")
              ? (color.label.split(".").at(-1) ?? color.label)
              : color.label;
            return `<button type="button" class="swatch-tile" data-pick-ref="${escapeHtml(color.ref)}" data-source="${sourceTag}" title="${escapeHtml(`${color.label} (${color.hex})${color.approved ? "" : " — not approved by D47"}`)}" aria-label="${escapeHtml(`${color.label} ${color.hex}`)}" aria-pressed="false">
              <span class="tile-fill" style="background:${escapeHtml(color.hex)};"></span>
              <span class="tile-step">${escapeHtml(step)}</span>
            </button>`;
          })
          .join("")}</div>
      </div>`,
    )
    .join("");
}

function editorRows(sources: ColorSources): string {
  const darkByName = new Map(sources.modes.dark.map((entry) => [entry.name, entry]));
  return sources.modes.light
    .map((lightEntry) => {
      const darkEntry = darkByName.get(lightEntry.name);
      if (!darkEntry) {
        throw new Error(`color.${lightEntry.name} has no dark counterpart in playground sources.`);
      }
      const groupId = roleGroupFor(lightEntry.name);
      return `<div class="editor-row" data-role-row="${escapeHtml(lightEntry.name)}" data-role-group="${escapeHtml(groupId)}">
        <div class="role-meta">
          <div class="role-title"><strong>${escapeHtml(lightEntry.path)}</strong>${lightEntry.alpha !== undefined ? `<span class="alpha-tag">alpha</span>` : ""}</div>
          <p class="note">${escapeHtml(lightEntry.description)}</p>
        </div>
        <div class="mode-cells">
          ${editorModeCell(sources, "light", lightEntry)}
          ${editorModeCell(sources, "dark", darkEntry)}
        </div>
      </div>`;
    })
    .join("\n      ");
}

function primitivePaletteStrip(sources: ColorSources): string {
  return sources.primitiveGroups
    .map(
      (group) => `<div class="palette-group">
        <div class="palette-group-head"><strong>${escapeHtml(group.label)}</strong>${group.description ? `<span class="note">${escapeHtml(group.description)}</span>` : ""}</div>
        <div class="palette-chips">${group.colors
          .map(
            (color) =>
              `<span class="palette-chip"><span class="chip-dot" style="background:${escapeHtml(color.hex)};"></span><code>${escapeHtml(color.label)}</code><small>${escapeHtml(color.hex)}</small></span>`,
          )
          .join("")}</div>
      </div>`,
    )
    .join("");
}

function initialSwatches(sources: ColorSources, mode: Mode): string {
  return [...sources.modes[mode]]
    .sort((a, b) => a.path.localeCompare(b.path, "en"))
    .map(
      (entry) => `<div class="swatch-card" data-swatch="${mode}:${escapeHtml(entry.name)}">
        <span class="chip" data-swatch-chip style="background:${escapeHtml(entry.resolvedValue)};"></span>
        <div class="meta"><strong>${escapeHtml(entry.path)}</strong><code data-swatch-value>${escapeHtml(entry.resolvedValue)}</code><small class="swatch-ref" data-swatch-ref>${escapeHtml(entry.ref)}</small></div>
      </div>`,
    )
    .join("");
}

const PLAYGROUND_CSS = `
.dev-pill, .alpha-tag, .custom-pill, .headroom-tag {
  display: inline-block;
  padding: 0.1rem 0.5rem;
  border-radius: var(--mk-radius-pill);
  font-size: var(--mk-font-size-xs);
  font-weight: var(--mk-font-weight-semibold);
  line-height: 1.4;
}
.dev-pill { background: var(--mk-color-highlight); color: var(--mk-color-on-highlight); }
.alpha-tag { background: var(--mk-color-accent-subtle); color: var(--mk-color-accent); }
.custom-pill { background: var(--mk-color-danger); color: var(--mk-color-on-danger); }
.custom-pill[hidden], .editor-row[hidden], .warning-banner[hidden], .popover-group[hidden], [hidden] { display: none; }
.headroom-tag { background: var(--mk-color-bg-subtle); color: var(--mk-color-text-secondary); border: 1px solid var(--mk-color-border); }
.toolbar { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-3); align-items: center; justify-content: space-between; }
.segmented { display: inline-flex; flex-wrap: wrap; gap: var(--mk-spacing-1); }
.segmented button[aria-pressed="true"] { border-color: var(--mk-color-accent); background: var(--mk-color-accent-subtle); color: var(--mk-color-accent); font-weight: var(--mk-font-weight-semibold); }
.warning-banner { padding: var(--mk-spacing-3) var(--mk-spacing-4); border: 1px solid var(--mk-color-danger); border-left-width: 4px; border-radius: var(--mk-radius-md); background: var(--mk-color-bg-subtle); color: var(--mk-color-danger); font-size: var(--mk-font-size-sm); font-weight: var(--mk-font-weight-medium); }
.palette-group { display: grid; gap: var(--mk-spacing-2); padding-top: var(--mk-spacing-3); }
.palette-group-head { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); align-items: baseline; }
.palette-chips { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); }
.palette-chip { display: inline-flex; align-items: center; gap: var(--mk-spacing-1); padding: 0.2rem 0.45rem; border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-md); background: var(--mk-color-bg); font-size: var(--mk-font-size-xs); }
.chip-dot { width: 0.85rem; height: 0.85rem; border-radius: var(--mk-radius-sm); border: 1px solid var(--mk-color-border-control); flex: none; }
.editor-list { display: grid; gap: var(--mk-spacing-3); }
.editor-row { display: grid; gap: var(--mk-spacing-3); padding: var(--mk-spacing-3); border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-md); background: var(--mk-color-bg); }
.role-meta { display: grid; gap: var(--mk-spacing-1); }
.role-title { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); align-items: center; }
.mode-cells { display: grid; gap: var(--mk-spacing-3); grid-template-columns: repeat(2, minmax(0, 1fr)); }
.editor-list[data-mode-filter="light"] .mode-cells,
.editor-list[data-mode-filter="dark"] .mode-cells { grid-template-columns: minmax(0, 1fr); }
.editor-list[data-mode-filter="light"] [data-mode-cell="dark"],
.editor-list[data-mode-filter="dark"] [data-mode-cell="light"] { display: none; }
.mode-control { display: grid; gap: var(--mk-spacing-2); padding: var(--mk-spacing-3); border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-md); background: var(--mk-color-surface); }
.mode-control[data-modified="true"] { border-color: var(--mk-color-accent); }
.control-head { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); align-items: center; }
.mode-badge { font-size: var(--mk-font-size-xs); font-weight: var(--mk-font-weight-semibold); text-transform: uppercase; letter-spacing: var(--mk-font-letter-spacing-label); color: var(--mk-color-text-muted); }
.resolved-code { font-size: var(--mk-font-size-xs); color: var(--mk-color-text-secondary); }
.reset-one { margin-left: auto; padding: 0.1rem 0.45rem; font-size: var(--mk-font-size-xs); }
.reset-one:disabled { opacity: 0.4; cursor: default; }
.control-inputs { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); align-items: center; }
.picker-trigger { flex: 1 1 9.5rem; min-width: 0; display: flex; align-items: center; gap: var(--mk-spacing-2); padding: var(--mk-spacing-1) var(--mk-spacing-2); border: 1px solid var(--mk-color-border-control); border-radius: var(--mk-radius-md); background: var(--mk-color-bg); color: var(--mk-color-text); text-align: left; }
.picker-trigger:hover { background: var(--mk-color-bg-subtle); border-color: var(--mk-color-accent); }
.picker-trigger[aria-expanded="true"] { border-color: var(--mk-color-accent); outline: 2px solid var(--mk-color-focus-ring); outline-offset: 1px; }
.picker-swatch { width: 1.5rem; height: 1.5rem; border-radius: var(--mk-radius-sm); border: 1px solid var(--mk-color-border-control); flex: none; }
.picker-meta { display: grid; min-width: 0; line-height: 1.2; }
.picker-label { font-family: var(--mk-font-family-mono); font-size: var(--mk-font-size-xs); font-weight: var(--mk-font-weight-semibold); color: var(--mk-color-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.picker-caret { margin-left: auto; color: var(--mk-color-text-muted); font-size: var(--mk-font-size-xs); flex: none; }
.swatch-popover { position: fixed; z-index: var(--mk-z-index-overlay); width: min(26rem, calc(100vw - 16px)); max-height: min(30rem, calc(100vh - 16px)); overflow-y: auto; display: grid; gap: var(--mk-spacing-3); padding: var(--mk-spacing-3); border: 1px solid var(--mk-color-border-strong); border-radius: var(--mk-radius-lg); background: var(--mk-color-surface); box-shadow: var(--mk-shadow-raised); }
.swatch-popover[hidden] { display: none; }
.popover-head { display: flex; align-items: center; justify-content: space-between; gap: var(--mk-spacing-2); }
.popover-close { padding: 0.15rem 0.5rem; font-size: var(--mk-font-size-md); line-height: 1; }
.popover-tools { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); align-items: center; justify-content: space-between; }
.popover-search { flex: 1 1 8rem; min-width: 0; padding: var(--mk-spacing-1) var(--mk-spacing-2); border: 1px solid var(--mk-color-border-control); border-radius: var(--mk-radius-md); background: var(--mk-color-bg); color: var(--mk-color-text); font-size: var(--mk-font-size-xs); }
.popover-section-label { font-size: var(--mk-font-size-xs); font-weight: var(--mk-font-weight-semibold); text-transform: uppercase; letter-spacing: var(--mk-font-letter-spacing-label); color: var(--mk-color-text-muted); padding-top: var(--mk-spacing-1); border-top: 1px solid var(--mk-color-border); }
.popover-scales { display: grid; gap: var(--mk-spacing-2); }
.popover-group { display: grid; gap: 0.25rem; }
.popover-group-label { font-size: var(--mk-font-size-xs); font-weight: var(--mk-font-weight-semibold); color: var(--mk-color-text-secondary); }
.popover-tiles { display: flex; flex-wrap: wrap; gap: 0.25rem; }
.swatch-tile { display: grid; justify-items: center; gap: 0.1rem; padding: 0.15rem; border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-sm); background: var(--mk-color-bg); min-width: 1.95rem; }
.swatch-tile:hover { border-color: var(--mk-color-accent); transform: translateY(-1px); }
.swatch-tile[aria-pressed="true"] { border-color: var(--mk-color-accent); outline: 2px solid var(--mk-color-focus-ring); outline-offset: 1px; background: var(--mk-color-accent-subtle); }
.tile-fill { width: 1.55rem; height: 1.15rem; border-radius: 3px; border: 1px solid var(--mk-color-border-control); }
.tile-step { font-family: var(--mk-font-family-mono); font-size: 0.6rem; color: var(--mk-color-text-secondary); }
.popover-custom { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); align-items: center; padding-top: var(--mk-spacing-2); border-top: 1px solid var(--mk-color-border); font-size: var(--mk-font-size-xs); }
.alpha-field { display: inline-flex; align-items: center; gap: var(--mk-spacing-1); font-size: var(--mk-font-size-xs); color: var(--mk-color-text-secondary); }
.alpha-input { width: 4.25rem; padding: var(--mk-spacing-1) var(--mk-spacing-2); border: 1px solid var(--mk-color-border-control); border-radius: var(--mk-radius-md); background: var(--mk-color-bg); color: var(--mk-color-text); font-family: var(--mk-font-family-mono); font-size: var(--mk-font-size-xs); }
.hex-picker { width: 2.1rem; height: 2.1rem; padding: 0; border: 1px solid var(--mk-color-border-control); border-radius: var(--mk-radius-md); background: transparent; cursor: pointer; flex: none; }
.hex-text { width: 5.5rem; padding: var(--mk-spacing-1) var(--mk-spacing-2); border: 1px solid var(--mk-color-border-control); border-radius: var(--mk-radius-md); background: var(--mk-color-bg); color: var(--mk-color-text); font-family: var(--mk-font-family-mono); font-size: var(--mk-font-size-xs); }
.headroom-grid { display: grid; gap: var(--mk-spacing-4); grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr)); }
.headroom-card { display: grid; gap: var(--mk-spacing-2); padding: var(--mk-spacing-4); border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-md); background: var(--mk-color-bg); }
.headroom-list { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--mk-spacing-2); font-size: var(--mk-font-size-sm); }
.headroom-item { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); align-items: center; justify-content: space-between; }
.warn { color: var(--mk-color-warning); font-weight: var(--mk-font-weight-semibold); white-space: nowrap; }
.swatch-card[data-modified="true"] { border-color: var(--mk-color-accent); }
.swatch-ref { font-family: var(--mk-font-family-mono); font-size: var(--mk-font-size-xs); color: var(--mk-color-text-muted); }
.export-grid { display: grid; gap: var(--mk-spacing-4); }
.export-box { display: grid; gap: var(--mk-spacing-2); }
.export-box h3 { font-size: var(--mk-font-size-md); }
.export-box pre { max-height: 22rem; overflow-y: auto; }
.workbench { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--mk-spacing-6); align-items: start; }
.preview-pane { display: grid; gap: var(--mk-spacing-4); background: var(--mk-color-surface); border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-lg); padding: var(--mk-spacing-5); order: -1; }
.preview-pane-head { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); align-items: center; justify-content: space-between; }
.live-canvas { display: grid; gap: var(--mk-spacing-3); padding: var(--mk-spacing-4); border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-lg); background: var(--mk-color-bg); color: var(--mk-color-text); }
.live-subtle { display: grid; gap: var(--mk-spacing-2); padding: var(--mk-spacing-3); border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-md); background-color: var(--mk-color-bg-subtle); background-image: linear-gradient(to right, var(--mk-color-grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--mk-color-grid-line) 1px, transparent 1px); background-size: var(--mk-layout-grid-size) var(--mk-layout-grid-size); }
.live-card { display: grid; gap: var(--mk-spacing-3); padding: var(--mk-spacing-4); border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-md); background: var(--mk-color-surface); box-shadow: var(--mk-shadow-raised); }
.live-row { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2); align-items: center; }
.live-btn { display: inline-flex; align-items: center; padding: 0.35rem 0.75rem; border-radius: var(--mk-radius-md); font-size: var(--mk-font-size-xs); font-weight: var(--mk-font-weight-semibold); border: 1px solid transparent; }
.live-btn.primary { background: var(--mk-color-accent); color: var(--mk-color-on-accent); }
.live-btn.hover { background: var(--mk-color-accent-hover); color: var(--mk-color-on-accent); }
.live-btn.secondary { background: var(--mk-color-surface); color: var(--mk-color-text); border-color: var(--mk-color-border-control); }
.live-btn.danger { background: var(--mk-color-danger); color: var(--mk-color-on-danger); }
.live-pill { display: inline-block; padding: 0.15rem 0.5rem; border-radius: var(--mk-radius-pill); font-size: var(--mk-font-size-xs); font-weight: var(--mk-font-weight-semibold); }
.live-pill.highlight { background: var(--mk-color-highlight); color: var(--mk-color-on-highlight); }
.live-pill.subtle { background: var(--mk-color-accent-subtle); color: var(--mk-color-accent); }
.live-focus { padding: 0.2rem 0.5rem; border-radius: var(--mk-radius-sm); border: 1px solid var(--mk-color-border-control); outline: 2px solid var(--mk-color-focus-ring); outline-offset: 2px; font-size: var(--mk-font-size-xs); }
.live-input { width: 100%; box-sizing: border-box; padding: 0.35rem 0.5rem; border: 1px solid var(--mk-color-border-control); border-radius: var(--mk-radius-md); background: var(--mk-color-surface); color: var(--mk-color-text); font-size: var(--mk-font-size-xs); }
.live-selected { padding: var(--mk-spacing-2) var(--mk-spacing-3); border-radius: var(--mk-radius-sm); background: var(--mk-color-selected-row); border-bottom: 2px solid var(--mk-color-border-strong); font-size: var(--mk-font-size-xs); }
.live-caption-wrap { display: grid; grid-template-columns: 1fr 1fr; border-radius: var(--mk-radius-md); overflow: hidden; border: 1px solid var(--mk-color-border); }
.live-caption-slot { padding: var(--mk-spacing-2); }
.live-caption-slot.dark-img { background: #000000; }
.live-caption-slot.light-img { background: #ffffff; }
.live-caption-bar { padding: 0.25rem 0.45rem; border-radius: var(--mk-radius-sm); background: var(--mk-color-caption-bar); color: var(--mk-color-text); font-size: var(--mk-font-size-xs); }
.live-statuses { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-3); font-size: var(--mk-font-size-xs); font-weight: var(--mk-font-weight-semibold); }
.mini-headroom { display: grid; gap: var(--mk-spacing-2); padding: var(--mk-spacing-3); border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-md); background: var(--mk-color-bg); font-size: var(--mk-font-size-xs); }
.quick-links { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-3); font-size: var(--mk-font-size-xs); }
@media (min-width: 1080px) {
  .workbench { grid-template-columns: minmax(0, 1.25fr) minmax(21rem, 0.75fr); }
  .preview-pane { order: 0; position: sticky; top: 4.25rem; max-height: calc(100vh - 5rem); overflow-y: auto; }
}
@media (max-width: 720px) { .mode-cells { grid-template-columns: minmax(0, 1fr); } }
`;

/**
 * Dev-only theme playground page (`docs/playground.html`, D61).
 * Never shipped in `dist/`, npm, CDN, or GitHub Pages.
 */
export function playgroundHtml(
  set: TokenSet,
  base: string,
  controls: string,
  groups: ExampleGroup[],
  sources: ColorSources,
): string {
  if (/<\/script/i.test(controls)) {
    throw new Error(
      'dist/controls.js contains "</script", which would end its inline <script> in docs/playground.html early.',
    );
  }

  const initialExport = exportColorFiles(sources);
  const shadow = tokenValue(set.shared, "shadow.raised");
  const payload = JSON.stringify({
    rawPrimitive: sources.rawPrimitive,
    rawPrimitiveText: sources.rawPrimitiveText,
    primitives: sources.primitives,
    tailwindColors: sources.tailwindGroups.flatMap((group) => group.colors),
    modes: sources.modes,
    contrastPairs: CONTRAST_PAIRS,
    tightHeadroomKeys: TIGHT_HEADROOM_KEYS,
  }).replaceAll("</", "<\\/");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>@manjunathhk/design-tokens theme playground (dev only)</title>
  <link rel="icon" type="image/svg+xml" href="${favicon(set)}">
  <script>
${controls}
  </script>
  <style>
${banner(set.version)}
${tokenRules(set)}
${base}
${PAGE_SHARED_CSS}
${PLAYGROUND_CSS}
  </style>
  <style id="live-preview-tokens"></style>
</head>
<body>
  <nav class="toc" aria-label="Sections">
    <strong>Theme playground</strong>
    <span class="dev-pill">Dev only</span>
    <button type="button" class="icon-button menu-toggle" id="menu-toggle" aria-expanded="false" aria-controls="toc-links" aria-label="Sections" title="Sections">${MENU_ICON}</button>
    <div class="toc-links" id="toc-links">
      <a href="#editor">Editor</a>
      <a href="#contrast">Contrast</a>
      <a href="#swatches">Swatches</a>
      <a href="#in-use">In use</a>
      <a href="#export">Export</a>
    </div>
    <div class="toc-actions">
      <button type="button" id="reset-all">Reset all</button>
      ${themeControlsMarkup()
        .replace('<div class="toc-actions">', "")
        .replace(/<\/div>$/, "")}
    </div>
  </nav>

  <main data-mk-container>
    <header class="stack">
      <h1>Theme playground</h1>
      <p class="lede">Dev-only palette editor for <code>@manjunathhk/design-tokens</code> v<code>${escapeHtml(set.version)}</code> (D61). Never shipped to <code>dist/</code>, npm, CDN, or GitHub Pages. Pick from approved primitives, full Tailwind scales, or the colour wheel, inspect live contrast and examples, then export DTCG JSON.</p>
    </header>

    <div class="workbench">
      <section class="stack" id="editor">
        <div class="toolbar">
          <h2>Semantic colour editor</h2>
          <span class="note" id="modified-count">0 modified</span>
        </div>
        <div class="toolbar">
          <div class="segmented" role="group" aria-label="Modes shown">
            <button type="button" data-mode-filter-btn="both" aria-pressed="true">Both</button>
            <button type="button" data-mode-filter-btn="light" aria-pressed="false">Light</button>
            <button type="button" data-mode-filter-btn="dark" aria-pressed="false">Dark</button>
          </div>
          <div class="segmented" role="group" aria-label="Role category">
            <button type="button" data-group-filter-btn="all" aria-pressed="true">All</button>
            ${ROLE_GROUPS.map(
              (group) =>
                `<button type="button" data-group-filter-btn="${escapeHtml(group.id)}" aria-pressed="false">${escapeHtml(group.label)}</button>`,
            ).join("")}
          </div>
        </div>
        <div class="warning-banner" id="custom-hex-warning" hidden>
          One or more tokens use colours outside <code>tokens/primitive/color.json</code> and are <strong>not approved by D47</strong>.
        </div>
        <details>
          <summary>Approved primitives reference <small>${sources.primitives.length} values in tokens/primitive/color.json</small></summary>
          ${primitivePaletteStrip(sources)}
        </details>
        <div class="editor-list" id="editor-list" data-mode-filter="both">
          ${editorRows(sources)}
        </div>
      </section>

      <aside class="preview-pane" id="live-preview" aria-label="Live preview">
        <div class="preview-pane-head">
          <h2>Live preview</h2>
          <div class="segmented" role="group" aria-label="Preview theme">
            <button type="button" data-mk-theme-choice="system" aria-pressed="true">System</button>
            <button type="button" data-mk-theme-choice="light" aria-pressed="false">Light</button>
            <button type="button" data-mk-theme-choice="dark" aria-pressed="false">Dark</button>
          </div>
        </div>
        <div class="preview-scope">
          <div class="live-canvas" id="live-canvas">
            <div class="live-subtle">
              <strong>Page &amp; subtle grid section</strong>
              <span style="color:var(--mk-color-text-secondary); font-size:var(--mk-font-size-xs);">Secondary body copy with an <span style="color:var(--mk-color-accent); text-decoration:underline;">accent link</span>.</span>
              <span style="color:var(--mk-color-text-muted); font-size:var(--mk-font-size-xs);">Muted metadata &middot; grid-line &amp; bg-subtle</span>
            </div>
            <div class="live-card">
              <div class="live-row">
                <span class="live-btn primary">Primary</span>
                <span class="live-btn hover">Hover</span>
                <span class="live-btn secondary">Secondary</span>
                <span class="live-btn danger">Danger</span>
              </div>
              <div class="live-row">
                <span class="live-pill highlight">Highlight</span>
                <span class="live-pill subtle">Accent subtle</span>
                <span class="live-focus">Focus ring</span>
              </div>
              <input type="text" class="live-input" value="Control border &amp; surface input" aria-label="Live input preview" readonly>
              <div class="live-statuses">
                <span style="color:var(--mk-color-info);">Info</span>
                <span style="color:var(--mk-color-success);">Success</span>
                <span style="color:var(--mk-color-warning);">Warning</span>
                <span style="color:var(--mk-color-danger);">Danger</span>
              </div>
              <div class="live-selected">Selected row over surface &middot; border-strong rule</div>
              <div class="live-caption-wrap">
                <div class="live-caption-slot dark-img"><div class="live-caption-bar">Caption over #000</div></div>
                <div class="live-caption-slot light-img"><div class="live-caption-bar">Caption over #FFF</div></div>
              </div>
            </div>
          </div>
        </div>
        <div class="mini-headroom" id="mini-headroom"></div>
        <div class="quick-links">
          <a href="#contrast">Full contrast table</a>
          <a href="#swatches">Swatches</a>
          <a href="#in-use">All example frames</a>
          <a href="#export">Export JSON</a>
        </div>
      </aside>
    </div>

    <section class="stack" id="contrast">
      <h2>Live contrast contract</h2>
      <p class="lede">Evaluates all ${CONTRAST_PAIRS.length} pairs per mode from <code>src/contrast.ts</code> (D52, D55, D57). Translucent backgrounds are composited over their <code>over</code> target. Tight-headroom pairs from #139 are highlighted below.</p>
      <div class="headroom-grid" id="headroom-summary"></div>
      <div class="stack" id="contrast-tables">
        ${MODES.map(
          (mode) => `<details open data-contrast-mode="${mode}">
            <summary>${modeTitle(mode)} contrast ratios <small data-contrast-summary="${mode}"></small></summary>
            <div class="table-wrap"><table>
              <thead><tr><th>FG token</th><th>FG value</th><th>BG token</th><th>BG value</th><th class="num">Ratio</th><th>Rule</th><th class="num">Margin</th><th>Result</th></tr></thead>
              <tbody data-contrast-body="${mode}"></tbody>
            </table></div>
          </details>`,
        ).join("")}
      </div>
    </section>

    <section class="stack preview-scope" id="swatches">
      <h2>Live swatches</h2>
      <p class="lede">Shows the resolved CSS value and source reference for every semantic colour token in both modes.</p>
      <div class="grid">
        ${MODES.map(
          (mode) => `<article class="stack">
            <h3>${modeTitle(mode)} swatches</h3>
            <div class="swatch-grid">${initialSwatches(sources, mode)}</div>
          </article>`,
        ).join("")}
      </div>
    </section>

    <section class="stack preview-scope" id="shadow">
      <h2>Live shadow review (D7)</h2>
      <p><code>shadow.raised</code> = <code>${escapeHtml(shadow)}</code></p>
      <div class="preview-grid">
        <div class="preview-card on-bg">
          <strong>Card on <code>color.bg</code></strong>
          <p>Raised depth on the page background.</p>
        </div>
        <div class="preview-card on-subtle">
          <strong>Card on <code>color.bg-subtle</code></strong>
          <p>The same token on the subtle background. Switch theme to review both modes.</p>
        </div>
      </div>
    </section>

    <section class="stack" id="in-use">
      <h2>Live token-in-use examples</h2>
      <p class="lede">Every preview uses <code>tokens.css</code> + <code>base.css</code> + its example CSS (D53) and updates live as you edit colours above.</p>
      ${groups.map((group) => groupBlock(set, base, groups, group)).join("\n    ")}
    </section>

    <section class="stack" id="export">
      <div class="toolbar">
        <h2>Export DTCG JSON</h2>
        <div class="segmented" role="group" aria-label="Export mode">
          <button type="button" data-export-mode="full" aria-pressed="true">Full DTCG files</button>
          <button type="button" data-export-mode="diff" aria-pressed="false">Changed tokens only</button>
        </div>
      </div>
      <p class="lede">Copy-paste ready JSON preserving <code>$description</code> and <code>$extensions["in.manjunathhk"].alpha</code> annotations.</p>
      <div class="warning-banner" id="export-custom-warning" hidden>
        Export contains Tailwind or custom hex values outside <code>tokens/primitive/color.json</code> that are <strong>not approved by D47</strong>.
      </div>
      <div class="export-grid">
        <div class="export-box">
          <h3><code>tokens/semantic/color.light.json</code></h3>
          ${codeBox("tokens/semantic/color.light.json", escapeHtml(initialExport.lightJson), initialExport.lightJson)}
        </div>
        <div class="export-box">
          <h3><code>tokens/semantic/color.dark.json</code></h3>
          ${codeBox("tokens/semantic/color.dark.json", escapeHtml(initialExport.darkJson), initialExport.darkJson)}
        </div>
        <div class="export-box">
          <h3><code>tokens/primitive/color.json</code></h3>
          ${codeBox("tokens/primitive/color.json", escapeHtml(initialExport.primitiveJson), initialExport.primitiveJson)}
        </div>
      </div>
    </section>
  </main>

  <div class="swatch-popover" id="swatch-popover" role="dialog" aria-label="Pick colour" hidden>
    <div class="popover-head">
      <div>
        <strong id="popover-title">Pick colour</strong>
        <div class="note" id="popover-hover-info">Choose a palette colour or custom hex</div>
      </div>
      <button type="button" class="popover-close" id="popover-close" aria-label="Close colour picker">&times;</button>
    </div>
    <div class="popover-tools">
      <input type="search" class="popover-search" id="popover-search" placeholder="Filter scales (e.g. amber, slate, pine)" aria-label="Filter palette scales">
    </div>
    <div class="popover-custom" id="popover-custom">
      <span>Colour wheel / hex (not D47):</span>
      <input type="color" class="hex-picker" id="popover-color-input" aria-label="Popover custom colour picker">
      <input type="text" class="hex-text" id="popover-hex-input" maxlength="7" spellcheck="false" aria-label="Popover custom hex">
    </div>
    <div class="popover-section-label">Approved primitives (D47)</div>
    <div class="popover-scales" id="popover-approved-scales">
      ${renderScaleGroups(sources.primitiveGroups, "approved")}
    </div>
    <div class="popover-section-label">Tailwind scales (dev-only &middot; needs D47 approval)</div>
    <div class="popover-scales" id="popover-tailwind-scales">
      ${renderScaleGroups(sources.tailwindGroups, "tailwind")}
    </div>
  </div>

  <script id="playground-data" type="application/json">${payload}</script>
  <script>
(() => {
  const data = JSON.parse(document.getElementById("playground-data").textContent);
  const approvedByRef = new Map(data.primitives.map((item) => [item.ref, item]));
  const tailwindByRef = new Map(data.tailwindColors.map((item) => [item.ref, item]));
  const HEX_RE = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
  const EXTENSION = "in.manjunathhk";

  const createInitialState = () => ({
    light: Object.fromEntries(data.modes.light.map((e) => [e.name, { value: e.ref, alpha: e.alpha }])),
    dark: Object.fromEntries(data.modes.dark.map((e) => [e.name, { value: e.ref, alpha: e.alpha }])),
  });

  const baseline = createInitialState();
  let state = createInitialState();
  let exportMode = "full";
  let activePickerKey = null;
  let activeTriggerEl = null;

  const popover = document.getElementById("swatch-popover");
  const popoverTitle = document.getElementById("popover-title");
  const popoverInfo = document.getElementById("popover-hover-info");
  const popoverSearch = document.getElementById("popover-search");
  const popoverColorInput = document.getElementById("popover-color-input");
  const popoverHexInput = document.getElementById("popover-hex-input");

  const parseRgb = (hex) => {
    const match = HEX_RE.exec(hex);
    if (!match) return null;
    return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
  };

  const resolveEntry = (mode, name) => {
    const baseEntry = data.modes[mode].find((e) => e.name === name);
    const current = state[mode][name];
    const approved = approvedByRef.get(current.value);
    const tailwind = tailwindByRef.get(current.value);
    const prim = approved || tailwind;
    const hex = prim ? prim.hex : current.value.toUpperCase();
    const isUnapproved = !approved;
    const label = prim ? prim.label : "custom";
    const alpha = current.alpha;
    let resolved = hex;
    if (typeof alpha === "number") {
      const rgb = parseRgb(hex);
      if (rgb) resolved = "rgba(" + rgb[0] + ", " + rgb[1] + ", " + rgb[2] + ", " + alpha + ")";
    }
    const modified = current.value !== baseline[mode][name].value || current.alpha !== baseline[mode][name].alpha;
    return { baseEntry, current, hex, isUnapproved, label, alpha, resolved, modified };
  };

  const parseCssColor = (value) => {
    const rgb = parseRgb(value);
    if (rgb) return [rgb[0], rgb[1], rgb[2], 1];
    const rgba = /^rgba\\((\\d+), (\\d+), (\\d+), (0|1|0?\\.\\d+)\\)$/.exec(value);
    if (rgba) return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), Number(rgba[4])];
    return [0, 0, 0, 1];
  };

  const luminance = (rgba) => {
    const lin = rgba.slice(0, 3).map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  };

  const contrastRatio = (fgRgba, bgRgba) => {
    const l1 = luminance(fgRgba);
    const l2 = luminance(bgRgba);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  const liveDeclarations = (mode, indent) =>
    data.modes[mode]
      .map((entry) => indent + "--" + entry.cssName + ": " + resolveEntry(mode, entry.name).resolved + ";")
      .join("\\n");

  const frameCss = () =>
    ":root {\\n" + liveDeclarations("light", "  ") + "\\n}\\n" +
    "@media (prefers-color-scheme: dark) { :root:not([data-theme=\\"light\\"]) {\\n" +
    liveDeclarations("dark", "  ") + "\\n} }\\n" +
    ":root[data-theme=\\"dark\\"] {\\n" + liveDeclarations("dark", "  ") + "\\n}";

  const scopeCss = () =>
    ".preview-scope {\\n" + liveDeclarations("light", "  ") + "\\n}\\n" +
    "@media (prefers-color-scheme: dark) { :root:not([data-theme=\\"light\\"]) .preview-scope {\\n" +
    liveDeclarations("dark", "  ") + "\\n} }\\n" +
    ":root[data-theme=\\"dark\\"] .preview-scope {\\n" + liveDeclarations("dark", "  ") + "\\n}";

  const applyFrameCss = (frame) => {
    const doc = frame.contentDocument;
    if (!doc?.head) return;
    let styleEl = doc.getElementById("live-tokens");
    if (!styleEl) {
      styleEl = doc.createElement("style");
      styleEl.id = "live-tokens";
      doc.head.appendChild(styleEl);
    }
    styleEl.textContent = frameCss();
  };

  window.__mkOnFrameReady = (frame) => applyFrameCss(frame);

  const buildExports = () => {
    const customEntries = {};
    const addedTailwind = {};
    const buildMode = (mode) => {
      const outColor = {};
      for (const baseEntry of data.modes[mode]) {
        const res = resolveEntry(mode, baseEntry.name);
        if (exportMode === "diff" && !res.modified) continue;
        let semanticValue = res.current.value;
        if (!approvedByRef.has(semanticValue)) {
          const tw = tailwindByRef.get(semanticValue);
          if (tw && tw.step) {
            if (!addedTailwind[tw.group]) addedTailwind[tw.group] = {};
            addedTailwind[tw.group][tw.step] = { $value: tw.hex };
            semanticValue = tw.ref;
          } else {
            const customKey = mode + "-" + baseEntry.name;
            customEntries[customKey] = { $value: res.hex };
            semanticValue = "{color.custom." + customKey + "}";
          }
        }
        const tokenObj = { $type: baseEntry.type };
        if (baseEntry.description) tokenObj.$description = baseEntry.description;
        tokenObj.$value = semanticValue;
        if (typeof res.alpha === "number") {
          tokenObj.$extensions = { [EXTENSION]: { alpha: res.alpha } };
        }
        outColor[baseEntry.name] = tokenObj;
      }
      return JSON.stringify({ color: outColor }, null, 2) + "\\n";
    };

    const lightJson = buildMode("light");
    const darkJson = buildMode("dark");
    const hasAddedTailwind = Object.keys(addedTailwind).length > 0;
    const hasCustomEntries = Object.keys(customEntries).length > 0;
    const hasCustomHex = hasAddedTailwind || hasCustomEntries;
    let primitiveJson;
    if (exportMode === "diff") {
      if (!hasCustomHex) {
        primitiveJson = "{}\\n";
      } else {
        const diffColor = { $type: "color" };
        for (const [scale, steps] of Object.entries(addedTailwind)) {
          diffColor[scale] = {
            $description: "Added from Tailwind " + scale + " (requires D47 approval).",
            ...steps,
          };
        }
        if (hasCustomEntries) {
          diffColor.custom = {
            $description: "Unapproved custom hex values from playground (requires D47 approval).",
            ...customEntries,
          };
        }
        primitiveJson = JSON.stringify({ color: diffColor }, null, 2) + "\\n";
      }
    } else if (hasCustomHex) {
      const mergedColor = { ...data.rawPrimitive.color };
      for (const [scale, steps] of Object.entries(addedTailwind)) {
        const existing = mergedColor[scale] && typeof mergedColor[scale] === "object"
          ? mergedColor[scale]
          : { $description: "Added from Tailwind " + scale + " (requires D47 approval)." };
        mergedColor[scale] = { ...existing, ...steps };
      }
      if (hasCustomEntries) {
        mergedColor.custom = {
          $description: "Unapproved custom hex values from playground (requires D47 approval).",
          ...customEntries,
        };
      }
      primitiveJson = JSON.stringify({ color: mergedColor }, null, 2) + "\\n";
    } else {
      primitiveJson = data.rawPrimitiveText;
    }
    return { lightJson, darkJson, primitiveJson, hasCustomHex };
  };

  const escapeText = (text) =>
    String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

  const bgLabel = (pair) => {
    if (pair.over === undefined) return "color." + pair.bg;
    const under = pair.over.startsWith("#") ? pair.over : "color." + pair.over;
    return "color." + pair.bg + " over " + under;
  };

  const renderContrast = () => {
    const summaryCards = [];
    const miniBadges = [];
    for (const mode of ["light", "dark"]) {
      const tightSet = new Set(data.tightHeadroomKeys[mode]);
      const rows = data.contrastPairs.map((pair) => {
        const fgVal = resolveEntry(mode, pair.fg).resolved;
        const bgVal = resolveEntry(mode, pair.bg).resolved;
        const fgRgba = parseCssColor(fgVal);
        let bgRgba = parseCssColor(bgVal);
        let overVal;
        if (pair.over !== undefined) {
          overVal = pair.over.startsWith("#") ? pair.over : resolveEntry(mode, pair.over).resolved;
          const under = parseCssColor(overVal);
          bgRgba = [
            bgRgba[0] * bgRgba[3] + under[0] * (1 - bgRgba[3]),
            bgRgba[1] * bgRgba[3] + under[1] * (1 - bgRgba[3]),
            bgRgba[2] * bgRgba[3] + under[2] * (1 - bgRgba[3]),
            1,
          ];
        }
        const ratio = contrastRatio(fgRgba, bgRgba);
        const margin = ratio - pair.min;
        const key = pair.fg + "|" + pair.bg + "|" + (pair.over ?? "");
        return { pair, fgVal, bgVal, overVal, ratio, margin, pass: ratio >= pair.min, is139: tightSet.has(key) };
      });

      const failing = rows.filter((r) => !r.pass);
      const lowest = Math.min(...rows.map((r) => r.ratio));
      const summaryEl = document.querySelector('[data-contrast-summary="' + mode + '"]');
      if (summaryEl) {
        summaryEl.textContent = failing.length === 0
          ? rows.length + " pairs pass \\u00b7 lowest " + lowest.toFixed(2)
          : failing.length + " of " + rows.length + " pairs fail \\u00b7 lowest " + lowest.toFixed(2);
      }

      const tbody = document.querySelector('[data-contrast-body="' + mode + '"]');
      if (tbody) {
        tbody.innerHTML = rows.map((r) => {
          const marginStr = (r.margin >= 0 ? "+" : "") + r.margin.toFixed(2);
          const marginClass = !r.pass ? "fail" : r.margin < 0.5 ? "warn" : "";
          const badge = r.is139 ? ' <span class="headroom-tag">#139</span>' : "";
          return "<tr>" +
            "<td>color." + escapeText(r.pair.fg) + badge + "</td>" +
            "<td><code>" + escapeText(r.fgVal) + "</code></td>" +
            "<td>" + escapeText(bgLabel(r.pair)) + "</td>" +
            "<td><code>" + escapeText(r.overVal ? r.bgVal + " over " + r.overVal : r.bgVal) + "</code></td>" +
            '<td class="num">' + r.ratio.toFixed(2) + "</td>" +
            "<td>&ge; " + r.pair.min + "</td>" +
            '<td class="num ' + marginClass + '">' + marginStr + "</td>" +
            "<td>" + (r.pass ? '<span class="pass">&#10003; pass</span>' : '<span class="fail">&#10007; fail</span>') + "</td>" +
            "</tr>";
        }).join("");
      }

      const topTight = [...rows].sort((a, b) => a.margin - b.margin).slice(0, 6);
      const title = mode[0].toUpperCase() + mode.slice(1);
      const worst = topTight[0];
      miniBadges.push(
        '<div class="headroom-item"><strong>' + title + "</strong>" +
          (failing.length
            ? '<span class="fail">' + failing.length + " failing (lowest " + lowest.toFixed(2) + ")</span>"
            : '<span class="pass">All pass (lowest ' + lowest.toFixed(2) + ")</span>") +
          (worst ? '<span class="note">Tightest: <code>color.' + escapeText(worst.pair.fg) + "</code> on <code>" + escapeText(bgLabel(worst.pair)) + "</code></span>" : "") +
        "</div>"
      );
      summaryCards.push(
        '<div class="headroom-card">' +
          "<div class=\\"toolbar\\"><strong>" + title + " tightest headroom (#139)</strong>" +
          (failing.length ? '<span class="fail">' + failing.length + " failing</span>" : '<span class="pass">All pass</span>') +
          "</div>" +
          '<ul class="headroom-list">' +
          topTight.map((r) => {
            const marginStr = (r.margin >= 0 ? "+" : "") + r.margin.toFixed(2);
            const cls = !r.pass ? "fail" : r.margin < 0.5 ? "warn" : "pass";
            return '<li class="headroom-item"><span><code>color.' + escapeText(r.pair.fg) + "</code> on <code>" + escapeText(bgLabel(r.pair)) + "</code>" +
              (r.is139 ? ' <span class="headroom-tag">#139</span>' : "") +
              '</span><span class="' + cls + '">' + r.ratio.toFixed(2) + ":1 (" + marginStr + ")</span></li>";
          }).join("") +
          "</ul></div>"
      );
    }
    const headroomEl = document.getElementById("headroom-summary");
    if (headroomEl) headroomEl.innerHTML = summaryCards.join("");
    const miniEl = document.getElementById("mini-headroom");
    if (miniEl) miniEl.innerHTML = miniBadges.join("");
  };

  const renderAll = () => {
    let modifiedCount = 0;
    let anyUnapproved = false;

    for (const mode of ["light", "dark"]) {
      for (const entry of data.modes[mode]) {
        const res = resolveEntry(mode, entry.name);
        if (res.modified) modifiedCount++;
        if (res.isUnapproved) anyUnapproved = true;

        const key = mode + ":" + entry.name;
        const cell = document.querySelector('[data-token-cell="' + key + '"]');
        if (cell) cell.dataset.modified = String(res.modified);
        const chip = document.querySelector('[data-chip="' + key + '"]');
        if (chip) chip.style.background = res.resolved;
        const code = document.querySelector('[data-resolved="' + key + '"]');
        if (code) code.textContent = res.resolved;
        const pickerLabel = document.querySelector('[data-picker-label="' + key + '"]');
        if (pickerLabel) pickerLabel.textContent = res.label;
        const badge = document.querySelector('[data-custom-badge="' + key + '"]');
        if (badge) badge.hidden = !res.isUnapproved;
        const resetBtn = document.querySelector('[data-reset-one="' + key + '"]');
        if (resetBtn) resetBtn.disabled = !res.modified;

        const colorInput = document.querySelector('[data-color-input="' + key + '"]');
        if (colorInput && colorInput.value.toUpperCase() !== res.hex) colorInput.value = res.hex;
        const hexInput = document.querySelector('[data-hex-input="' + key + '"]');
        if (hexInput && document.activeElement !== hexInput) hexInput.value = res.hex;
        const alphaInput = document.querySelector('[data-alpha-for="' + key + '"]');
        if (alphaInput && document.activeElement !== alphaInput && typeof res.alpha === "number") {
          alphaInput.value = String(res.alpha);
        }

        const swatch = document.querySelector('[data-swatch="' + key + '"]');
        if (swatch) {
          swatch.dataset.modified = String(res.modified);
          const sChip = swatch.querySelector("[data-swatch-chip]");
          if (sChip) sChip.style.background = res.resolved;
          const sVal = swatch.querySelector("[data-swatch-value]");
          if (sVal) sVal.textContent = res.resolved;
          const sRef = swatch.querySelector("[data-swatch-ref]");
          if (sRef) sRef.textContent = res.isUnapproved ? res.label + " " + res.hex + " (not D47)" : res.current.value;
        }
      }
    }

    const modEl = document.getElementById("modified-count");
    if (modEl) modEl.textContent = modifiedCount + " modified";

    const customWarn = document.getElementById("custom-hex-warning");
    if (customWarn) customWarn.hidden = !anyUnapproved;

    const styleEl = document.getElementById("live-preview-tokens");
    if (styleEl) styleEl.textContent = scopeCss();

    document.querySelectorAll("iframe.preview").forEach(applyFrameCss);

    renderContrast();

    const exported = buildExports();
    const exportWarn = document.getElementById("export-custom-warning");
    if (exportWarn) exportWarn.hidden = !exported.hasCustomHex;

    const exportBoxes = [
      ["tokens/semantic/color.light.json", exported.lightJson],
      ["tokens/semantic/color.dark.json", exported.darkJson],
      ["tokens/primitive/color.json", exported.primitiveJson],
    ];
    for (const [label, json] of exportBoxes) {
      const btn = document.querySelector('[data-copy][aria-label="Copy ' + label + '"]');
      if (btn) {
        btn.dataset.copy = json;
        const pre = btn.parentElement?.querySelector("pre");
        if (pre) pre.textContent = json;
      }
    }
  };

  const syncPopover = () => {
    if (!activePickerKey) return;
    const [mode, name] = activePickerKey.split(":");
    const res = resolveEntry(mode, name);
    popoverTitle.textContent = (mode === "light" ? "Light" : "Dark") + " color." + name;
    popoverInfo.textContent = res.label + " (" + res.hex + ")" + (res.isUnapproved ? " — not approved by D47" : "");
    popover.querySelectorAll("[data-pick-ref]").forEach((tile) => {
      tile.setAttribute("aria-pressed", String(tile.dataset.pickRef === res.current.value));
    });
    popoverColorInput.value = res.hex;
    if (document.activeElement !== popoverHexInput) popoverHexInput.value = res.hex;
  };

  const closePopover = (restoreFocus = false) => {
    if (popover.hidden) return;
    popover.hidden = true;
    if (activeTriggerEl) {
      activeTriggerEl.setAttribute("aria-expanded", "false");
      if (restoreFocus) activeTriggerEl.focus();
    }
    activePickerKey = null;
    activeTriggerEl = null;
  };

  const openPopover = (trigger) => {
    const key = trigger.dataset.pickerTrigger;
    if (activePickerKey === key && !popover.hidden) {
      closePopover();
      return;
    }
    if (activeTriggerEl) activeTriggerEl.setAttribute("aria-expanded", "false");
    activePickerKey = key;
    activeTriggerEl = trigger;
    trigger.setAttribute("aria-expanded", "true");
    popoverSearch.value = "";
    popover.querySelectorAll("[data-scale-name]").forEach((group) => {
      group.hidden = false;
    });
    syncPopover();
    popover.hidden = false;

    const rect = trigger.getBoundingClientRect();
    const popRect = popover.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - popRect.width - 8));
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const top = spaceBelow >= popRect.height || spaceBelow >= rect.top
      ? Math.min(rect.bottom + 6, window.innerHeight - popRect.height - 8)
      : Math.max(8, rect.top - popRect.height - 6);
    popover.style.left = left + "px";
    popover.style.top = top + "px";
  };

  const editorList = document.getElementById("editor-list");
  editorList.addEventListener("change", (event) => {
    const target = event.target;
    if (target.matches("[data-color-input]")) {
      const [mode, name] = target.dataset.colorInput.split(":");
      state[mode][name].value = target.value.toUpperCase();
      renderAll();
      syncPopover();
    } else if (target.matches("[data-alpha-for]")) {
      const [mode, name] = target.dataset.alphaFor.split(":");
      const parsed = Number.parseFloat(target.value);
      if (Number.isFinite(parsed)) {
        state[mode][name].alpha = Math.min(1, Math.max(0, Math.round(parsed * 100) / 100));
        renderAll();
      }
    }
  });

  editorList.addEventListener("input", (event) => {
    const target = event.target;
    if (target.matches("[data-color-input]")) {
      const [mode, name] = target.dataset.colorInput.split(":");
      state[mode][name].value = target.value.toUpperCase();
      renderAll();
      syncPopover();
    } else if (target.matches("[data-hex-input]")) {
      const [mode, name] = target.dataset.hexInput.split(":");
      const raw = target.value.trim();
      const normalized = raw.startsWith("#") ? raw : "#" + raw;
      if (HEX_RE.test(normalized)) {
        state[mode][name].value = normalized.toUpperCase();
        renderAll();
        syncPopover();
      }
    }
  });

  editorList.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-picker-trigger]");
    if (trigger) {
      openPopover(trigger);
      return;
    }
    const btn = event.target.closest("[data-reset-one]");
    if (!btn) return;
    const [mode, name] = btn.dataset.resetOne.split(":");
    state[mode][name] = { ...baseline[mode][name] };
    renderAll();
    syncPopover();
  });

  popoverSearch.addEventListener("input", () => {
    const query = popoverSearch.value.trim().toLowerCase();
    popover.querySelectorAll("[data-scale-name]").forEach((group) => {
      group.hidden = query !== "" && !group.dataset.scaleName.includes(query);
    });
  });

  popover.addEventListener("click", (event) => {
    const tile = event.target.closest("[data-pick-ref]");
    if (tile && activePickerKey) {
      const [mode, name] = activePickerKey.split(":");
      state[mode][name].value = tile.dataset.pickRef;
      renderAll();
      closePopover(true);
    }
  });

  popover.addEventListener("mouseover", (event) => {
    const tile = event.target.closest("[data-pick-ref]");
    if (!tile) return;
    const prim = approvedByRef.get(tile.dataset.pickRef) || tailwindByRef.get(tile.dataset.pickRef);
    if (prim) {
      popoverInfo.textContent = prim.label + " (" + prim.hex + ")" + (prim.approved ? "" : " — not approved by D47");
    }
  });

  popoverColorInput.addEventListener("input", () => {
    if (!activePickerKey) return;
    const [mode, name] = activePickerKey.split(":");
    state[mode][name].value = popoverColorInput.value.toUpperCase();
    renderAll();
    syncPopover();
  });

  popoverHexInput.addEventListener("input", () => {
    if (!activePickerKey) return;
    const raw = popoverHexInput.value.trim();
    const normalized = raw.startsWith("#") ? raw : "#" + raw;
    if (HEX_RE.test(normalized)) {
      const [mode, name] = activePickerKey.split(":");
      state[mode][name].value = normalized.toUpperCase();
      renderAll();
      syncPopover();
    }
  });

  document.getElementById("popover-close").addEventListener("click", () => closePopover(true));

  document.addEventListener("click", (event) => {
    if (popover.hidden) return;
    if (event.target.closest("#swatch-popover") || event.target.closest("[data-picker-trigger]")) return;
    closePopover();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !popover.hidden) closePopover(true);
  });

  document.getElementById("reset-all").addEventListener("click", () => {
    state = createInitialState();
    renderAll();
    syncPopover();
  });

  for (const btn of document.querySelectorAll("[data-mode-filter-btn]")) {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.modeFilterBtn;
      editorList.dataset.modeFilter = filter;
      document.querySelectorAll("[data-mode-filter-btn]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b === btn));
      });
    });
  }

  for (const btn of document.querySelectorAll("[data-group-filter-btn]")) {
    btn.addEventListener("click", () => {
      const group = btn.dataset.groupFilterBtn;
      document.querySelectorAll("[data-group-filter-btn]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      document.querySelectorAll("[data-role-row]").forEach((row) => {
        row.hidden = group !== "all" && row.dataset.roleGroup !== group;
      });
    });
  }

  for (const btn of document.querySelectorAll("[data-export-mode]")) {
    btn.addEventListener("click", () => {
      exportMode = btn.dataset.exportMode;
      document.querySelectorAll("[data-export-mode]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      renderAll();
    });
  }

  renderAll();
})();
  </script>
  <script>
${PAGE_SHARED_SCRIPT}
  </script>
</body>
</html>
`;
}
