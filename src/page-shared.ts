import {
  forceHtml,
  forceStates,
  usedProperties,
  type Example,
  type ExampleGroup,
  type ForcedState,
} from "./specimen-examples.js";
import type { Mode, Token, TokenSet } from "./tokens.js";

export const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const tokenValue = (tokens: Token[], path: string) =>
  String(tokens.find((token) => token.path === path)?.value ?? "");

export const tokenSection = (tokens: Token[], prefix: string) =>
  tokens
    .filter((token) => token.path.startsWith(prefix))
    .sort((a, b) => a.path.localeCompare(b.path, "en"));

export const declarations = (tokens: Token[], indent: string) =>
  tokens.map((token) => `${indent}--${token.name}: ${token.value};`).join("\n");

export function tokenRules(set: TokenSet): string {
  return `:root {
${declarations([...set.modes.light, ...set.shared], "  ")}
  color-scheme: light;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
${declarations(set.modes.dark, "    ")}
    color-scheme: dark;
  }
}

:root[data-theme="dark"] {
${declarations(set.modes.dark, "  ")}
  color-scheme: dark;
}`;
}

export const modeTitle = (mode: Mode) => mode[0]?.toUpperCase() + mode.slice(1);

/** Inline stroke icons for specimen/playground controls; drawn in currentColor, hidden from assistive tech. */
export const icon = (name: string, paths: string) =>
  `<svg class="icon icon-${name}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;

export const MENU_ICON = icon("menu", '<path d="M4 6h16M4 12h16M4 18h16"/>');
export const WIDTH_FIT_ICON = icon(
  "width-fit",
  '<rect x="3" y="4" width="18" height="16" rx="2.5"/><rect x="7.5" y="7" width="9" height="10" rx="1" fill="currentColor" fill-opacity="0.22"/>',
);
export const WIDTH_FULL_ICON = icon(
  "width-full",
  '<rect x="3" y="4" width="18" height="16" rx="2.5" fill="currentColor" fill-opacity="0.16"/><path d="M8 12h8M8 12l2-2M8 12l2 2M16 12l-2-2M16 12l-2 2"/>',
);
export const SYSTEM_ICON = icon(
  "system",
  '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
);
export const SUN_ICON = icon(
  "sun",
  '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.28 5.28l1.42 1.42M17.3 17.3l1.42 1.42M2.5 12h2M19.5 12h2M5.28 18.72l1.42-1.42M17.3 6.7l1.42-1.42"/>',
);
export const MOON_ICON = icon(
  "moon",
  '<path d="M20.35 15.35A8.5 8.5 0 0 1 8.65 3.65a8.5 8.5 0 1 0 11.7 11.7Z"/>',
);
export const COPY_ICON = icon(
  "copy",
  '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
);
export const CHECK_ICON = icon("check", '<path d="M20 6 9 17l-5-5"/>');

/** Token bars on an accent tile, coloured from the built tokens so it follows the palette and the OS theme. */
export function favicon(set: TokenSet): string {
  const fill = (mode: Mode) =>
    `.tile { fill: ${tokenValue(set.modes[mode], "color.accent")}; } .bars { fill: ${tokenValue(set.modes[mode], "color.on-accent")}; }`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>${fill("light")} @media (prefers-color-scheme: dark) { ${fill("dark")} }</style><rect class="tile" width="32" height="32" rx="7"/><g class="bars"><rect x="7" y="8" width="18" height="4" rx="2"/><rect x="7" y="14" width="13" height="4" rx="2"/><rect x="7" y="20" width="8" height="4" rx="2"/></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Code with its copy button in the top-right corner of the box. `shown` is already escaped. */
export const codeBox = (label: string, shown: string, copied: string) =>
  `<div class="code"><pre>${shown}</pre><button type="button" class="icon-button copy-button" aria-label="Copy ${escapeHtml(label)}" title="Copy" data-copy="${escapeHtml(copied)}">${COPY_ICON}${CHECK_ICON}</button></div>`;

export const STATE_LABELS: Record<ForcedState, string> = {
  hover: "Hover",
  "focus-visible": "Keyboard focus",
  active: "Pressed",
};

/** Styles for the preview frame itself, never part of a snippet. */
export const PREVIEW_CSS = `body { min-height: 0; padding: var(--mk-spacing-5); }
.preview-copy { position: relative; }
.preview-state { margin-top: var(--mk-spacing-5); padding-top: var(--mk-spacing-3); border-top: 1px dashed var(--mk-color-border); }
.preview-state-label { margin-bottom: var(--mk-spacing-3); color: var(--mk-color-text-muted); font-size: var(--mk-font-size-xs); font-weight: var(--mk-font-weight-semibold); letter-spacing: var(--mk-font-letter-spacing-label); text-transform: uppercase; }`;

/** A standalone page: token rules, base.css and the example's CSS, nothing from the specimen (D53). */
export function previewDoc(
  set: TokenSet,
  base: string,
  groups: ExampleGroup[],
  group: ExampleGroup,
  example: Example,
): string {
  const needed = example.needs.map((id) => {
    const css = groups.find((candidate) => candidate.id === id)?.css;
    if (css === undefined)
      throw new Error(
        `Example ${group.id}/${example.id} needs group "${id}", which does not exist.`,
      );
    return css;
  });
  // Strip autofocus inside preview iframes so off-screen examples (e.g. confirm-delete)
  // do not steal focus and scroll the host page on load; copy snippets keep autofocus.
  const previewHtml = example.html.replace(/\s+autofocus(?=\s|>|\/|=)/gi, "");
  // Each copy is its own positioned box, so out-of-flow content (menus,
  // dialogs, skip links) stays inside it instead of overlapping the next one.
  const copy = (html: string) =>
    `<div class="preview-copy" style="min-height:${example.minHeight};">${html}</div>`;
  const forced = example.states
    .map(
      (state) =>
        `<div class="preview-state" inert><p class="preview-state-label">${STATE_LABELS[state]}</p>${copy(forceHtml(previewHtml, state))}</div>`,
    )
    .join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
${tokenRules(set)}
${forceStates(base)}
${[...needed, group.css].map(forceStates).join("\n")}
${PREVIEW_CSS}
</style>
</head>
<body>
${copy(previewHtml)}${forced}
</body>
</html>`;
}

export const codeBlock = (label: string, code: string) =>
  `<details><summary>${escapeHtml(label)}</summary>${codeBox(label, escapeHtml(code), code)}</details>`;

const stateNote = (example: Example) =>
  example.states.length === 0
    ? ""
    : ` Forced below it: ${example.states.map((state) => STATE_LABELS[state].toLowerCase()).join(", ")}.`;

/** The full-column preview keeps the plain title; narrower ones name their width. */
export const previewFrame = (
  set: TokenSet,
  base: string,
  groups: ExampleGroup[],
  group: ExampleGroup,
  example: Example,
  width: string,
) => {
  const label = width === "100%" ? "" : ` (${width})`;
  return `<iframe class="preview" title="${escapeHtml(`${group.title}: ${example.title}`)} preview${escapeHtml(label)}" style="width:${escapeHtml(width)};" srcdoc="${escapeHtml(previewDoc(set, base, groups, group, example))}"></iframe>`;
};

export const exampleBlock = (
  set: TokenSet,
  base: string,
  groups: ExampleGroup[],
  group: ExampleGroup,
  example: Example,
) => `<article class="example stack">
        <div class="stack tight">
          <h4>${escapeHtml(example.title)}</h4>
          <p class="note">${escapeHtml(example.note)}${stateNote(example)}</p>
        </div>
        <div class="preview-row">${example.widths
          .map((width) => previewFrame(set, base, groups, group, example, width))
          .join("")}</div>
        ${codeBlock(`${example.title} HTML`, example.html)}
      </article>`;

export const groupBlock = (
  set: TokenSet,
  base: string,
  groups: ExampleGroup[],
  group: ExampleGroup,
) => `<div class="stack example-group" id="in-use-${group.id}">
      <h3>${escapeHtml(group.title)}</h3>
      <p class="lede">${escapeHtml(group.note)}</p>
      <p class="tokens-used"><span>Tokens used</span> ${usedProperties(group.css)
        .map((name) => `<code>${escapeHtml(name)}</code>`)
        .join(" ")}</p>
      ${codeBlock(`${group.title} CSS`, group.css)}
      ${group.examples.map((example) => exampleBlock(set, base, groups, group, example)).join("\n      ")}
    </div>`;

export const themeControlsMarkup = () => `<div class="toc-actions">
      <button type="button" class="icon-button" id="width-toggle" data-mk-width-toggle aria-pressed="false" aria-label="Full width" title="Full width">${WIDTH_FIT_ICON}${WIDTH_FULL_ICON}</button>
      <div class="theme-switch" id="theme-switch" role="group" aria-label="Theme">
        <button type="button" class="icon-button" data-mk-theme-choice="system" aria-pressed="true" aria-label="System theme" title="System theme">${SYSTEM_ICON}</button>
        <button type="button" class="icon-button" data-mk-theme-choice="light" aria-pressed="false" aria-label="Light theme" title="Light theme">${SUN_ICON}</button>
        <button type="button" class="icon-button" data-mk-theme-choice="dark" aria-pressed="false" aria-label="Dark theme" title="Dark theme">${MOON_ICON}</button>
      </div>
    </div>`;

/** Base layout and component styles shared between the specimen and dev playground pages. */
export const PAGE_SHARED_CSS = `html { scroll-padding-top: 4.5rem; scroll-behavior: smooth; font-family: var(--mk-font-family-sans); font-size: var(--mk-font-size-base); line-height: var(--mk-font-line-height-normal); }
body { margin: 0; background: var(--mk-color-bg); color: var(--mk-color-text); }
h1, h2, h3 { margin: 0; font-family: var(--mk-font-family-display); line-height: var(--mk-font-line-height-snug); letter-spacing: var(--mk-font-letter-spacing-heading); text-wrap: balance; }
h1 { font-size: var(--mk-font-size-2xl); letter-spacing: var(--mk-font-letter-spacing-display); }
h2 { font-size: var(--mk-font-size-xl); }
h3 { font-size: var(--mk-font-size-lg); }
h4 { margin: 0; font-size: var(--mk-font-size-md); font-weight: var(--mk-font-weight-semibold); }
.stack.tight { gap: var(--mk-spacing-1); }
.note { color: var(--mk-color-text-secondary); font-size: var(--mk-font-size-sm); }
.example-group + .example-group { margin-top: var(--mk-spacing-8); padding-top: var(--mk-spacing-8); border-top: 1px solid var(--mk-color-border); }
.example { padding-top: var(--mk-spacing-4); }
.preview-row { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-4); align-items: flex-start; }
.preview { display: block; max-width: 100%; height: 6rem; border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-md); }
.code { position: relative; }
.code pre { padding-right: var(--mk-spacing-10); }
.tokens-used { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-1) var(--mk-spacing-2); align-items: baseline; max-width: none; font-size: var(--mk-font-size-sm); }
.tokens-used span { color: var(--mk-color-text-muted); font-weight: var(--mk-font-weight-semibold); }
.tokens-used code { font-size: var(--mk-font-size-xs); }
p { margin: 0; max-width: 65ch; text-wrap: pretty; }
.lede { color: var(--mk-color-text-secondary); }
.toc { position: sticky; top: 0; z-index: var(--mk-z-index-nav); display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2) var(--mk-spacing-5); align-items: center; padding: var(--mk-spacing-3) var(--mk-layout-gutter); background: var(--mk-color-bg); border-bottom: 1px solid var(--mk-color-border); font-size: var(--mk-font-size-sm); }
.toc a { color: var(--mk-color-text-secondary); text-decoration: none; }
.toc a:hover { color: var(--mk-color-accent); text-decoration: underline; }
.toc-links { display: flex; flex-wrap: wrap; gap: var(--mk-spacing-2) var(--mk-spacing-5); }
.toc-actions { display: flex; gap: var(--mk-spacing-2); margin-left: auto; align-items: center; }
button { cursor: pointer; border: 1px solid var(--mk-color-border-control); border-radius: var(--mk-radius-pill); background: var(--mk-color-surface); color: var(--mk-color-text); padding: var(--mk-spacing-1) var(--mk-spacing-3); font-size: var(--mk-font-size-sm); transition: background-color var(--mk-motion-duration-fast) var(--mk-motion-ease); }
button:hover { background: var(--mk-color-accent-subtle); }
.icon-button { display: inline-grid; place-items: center; padding: var(--mk-spacing-2); }
.icon-button .icon { width: 1.125rem; height: 1.125rem; }
.icon-button[aria-pressed="true"] { border-color: var(--mk-color-accent); background: var(--mk-color-accent-subtle); color: var(--mk-color-accent); }
#width-toggle .icon-width-full, #width-toggle[aria-pressed="true"] .icon-width-fit { display: none; }
#width-toggle[aria-pressed="true"] .icon-width-full { display: block; }
.menu-toggle { display: none; }
.theme-switch { display: inline-flex; gap: 2px; padding: 3px; border: 1px solid var(--mk-color-border-control); border-radius: var(--mk-radius-pill); background: var(--mk-color-surface); }
.theme-switch .icon-button { padding: var(--mk-spacing-1); border-color: transparent; background: transparent; color: var(--mk-color-text-muted); }
.theme-switch .icon-button:hover { color: var(--mk-color-text); }
.theme-switch .icon-button[aria-pressed="true"] { border-color: transparent; background: var(--mk-color-accent-subtle); color: var(--mk-color-accent); }
.snippet { display: grid; gap: var(--mk-spacing-2); }
.copy-button { position: absolute; top: var(--mk-spacing-1); right: var(--mk-spacing-1); border-color: transparent; background: transparent; color: var(--mk-color-text-muted); }
.copy-button:hover { color: var(--mk-color-text); }
.icon-button.copy-button .icon { width: 1rem; height: 1rem; }
.copy-button .icon-check, .copy-button[data-copied] .icon-copy { display: none; }
.copy-button[data-copied] .icon-check { display: block; }
:focus-visible { outline: 2px solid var(--mk-color-focus-ring); outline-offset: 2px; }
main { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--mk-spacing-12); padding: var(--mk-spacing-10) var(--mk-layout-gutter) var(--mk-spacing-24); }
section { background: var(--mk-color-surface); border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-lg); padding: var(--mk-spacing-6); }
.stack { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--mk-spacing-4); align-content: start; }
.grid > * { min-width: 0; }
.grid { display: grid; gap: var(--mk-spacing-6); grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr)); }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { border-bottom: 1px solid var(--mk-color-border); text-align: left; padding: var(--mk-spacing-2) var(--mk-spacing-3); vertical-align: middle; }
thead th { font-size: var(--mk-font-size-xs); font-weight: var(--mk-font-weight-semibold); text-transform: uppercase; letter-spacing: var(--mk-font-letter-spacing-label); color: var(--mk-color-text-muted); white-space: nowrap; }
tbody th { font-family: var(--mk-font-family-mono); font-size: var(--mk-font-size-sm); font-weight: var(--mk-font-weight-medium); }
tbody tr:hover { background: var(--mk-color-accent-subtle); }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.pass { color: var(--mk-color-success); font-weight: var(--mk-font-weight-semibold); white-space: nowrap; }
.fail { color: var(--mk-color-danger); font-weight: var(--mk-font-weight-semibold); white-space: nowrap; }
code, pre { font-family: var(--mk-font-family-mono); font-size: var(--mk-font-size-sm); }
pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; padding: var(--mk-spacing-3); border-radius: var(--mk-radius-md); background: var(--mk-color-bg-subtle); }
details { border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-md); padding: 0 var(--mk-spacing-4); }
details[open] { padding-bottom: var(--mk-spacing-4); }
summary { cursor: pointer; padding: var(--mk-spacing-3) 0; font-weight: var(--mk-font-weight-semibold); }
summary small { margin-left: var(--mk-spacing-3); font-weight: var(--mk-font-weight-regular); color: var(--mk-color-text-muted); }
.swatch-grid { display: grid; gap: var(--mk-spacing-4); grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr)); }
.swatch-card { border: 1px solid var(--mk-color-border); border-radius: var(--mk-radius-lg); overflow: hidden; background: var(--mk-color-surface); }
.swatch-card .chip { display: block; height: 5.5rem; border-bottom: 1px solid var(--mk-color-border); }
.swatch-card .meta { display: grid; gap: var(--mk-spacing-1); padding: var(--mk-spacing-3); font-size: var(--mk-font-size-sm); overflow-wrap: anywhere; }
.swatch-card code { font-size: var(--mk-font-size-xs); color: var(--mk-color-text-secondary); }
.preview-card { padding: var(--mk-spacing-4); border-radius: var(--mk-radius-lg); border: 1px solid var(--mk-color-border); box-shadow: var(--mk-shadow-raised); }
.preview-card.on-bg { background: var(--mk-color-bg); }
.preview-card.on-subtle { background: var(--mk-color-bg-subtle); }
.preview-grid { display: grid; gap: var(--mk-spacing-4); grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }
/* breakpoint.md: the section links collapse behind the menu button; full width is a no-op this narrow. */
@media (max-width: 900px) {
  .menu-toggle { display: inline-grid; margin-left: auto; }
  .toc-actions { margin-left: 0; }
  #width-toggle { display: none; }
  .toc-links { display: none; order: 1; flex-basis: 100%; flex-direction: column; gap: 0; padding-top: var(--mk-spacing-2); border-top: 1px solid var(--mk-color-border); }
  .toc[data-open] .toc-links { display: flex; }
  .toc-links a { padding: var(--mk-spacing-2) 0; }
}
@media (max-width: 40rem) { section { padding: var(--mk-spacing-4); } }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }`;

/** Shared client behaviour: preview iframe sizing/theme sync, mobile menu toggle, copy buttons. */
export const PAGE_SHARED_SCRIPT = `    const root = document.documentElement;
    const frames = [...document.querySelectorAll("iframe.preview")];
    const themeFrame = (frame) => {
      const frameRoot = frame.contentDocument?.documentElement;
      if (!frameRoot) return;
      if (root.dataset.theme) frameRoot.dataset.theme = root.dataset.theme;
      else delete frameRoot.dataset.theme;
    };
    const fitFrame = (frame) => {
      const frameRoot = frame.contentDocument?.documentElement;
      if (frameRoot) frame.style.height = Math.ceil(frameRoot.getBoundingClientRect().height) + "px";
    };
    const setUpFrame = (frame) => {
      themeFrame(frame);
      fitFrame(frame);
      if (typeof window.__mkOnFrameReady === "function") window.__mkOnFrameReady(frame);
      new frame.contentWindow.ResizeObserver(() => fitFrame(frame)).observe(frame.contentDocument.documentElement);
    };
    for (const frame of frames) {
      frame.addEventListener("load", () => setUpFrame(frame));
      if (frame.contentDocument?.body?.childElementCount) setUpFrame(frame);
    }

    // controls.js owns the theme switch; follow its data-theme into every preview.
    new MutationObserver(() => frames.forEach(themeFrame)).observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const toc = document.querySelector(".toc");
    const menuToggle = document.getElementById("menu-toggle");
    const setMenu = (open) => {
      toc.toggleAttribute("data-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
    };
    menuToggle.addEventListener("click", () => setMenu(!toc.hasAttribute("data-open")));
    document.getElementById("toc-links").addEventListener("click", (event) => {
      if (event.target.closest("a")) setMenu(false);
    });
    toc.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !toc.hasAttribute("data-open")) return;
      setMenu(false);
      menuToggle.focus();
    });
    window.matchMedia("(max-width: 900px)").addEventListener("change", () => setMenu(false));

    for (const button of document.querySelectorAll("[data-copy]")) {
      button.addEventListener("click", async () => {
        const label = button.getAttribute("aria-label");
        const say = (text) => {
          button.setAttribute("aria-label", text);
          button.title = text;
        };
        try {
          await navigator.clipboard.writeText(button.dataset.copy);
          button.toggleAttribute("data-copied", true);
          say("Copied");
        } catch {
          // Select the code so the reader can copy it by hand.
          getSelection().selectAllChildren(button.parentElement.querySelector("pre"));
          say("Press Ctrl+C to copy");
        }
        setTimeout(() => {
          button.removeAttribute("data-copied");
          button.setAttribute("aria-label", label);
          button.title = "Copy";
        }, 1500);
      });
    }`;
