import { banner } from "./css.js";
import { backgroundLabel, measureContrast, type ContrastResult } from "./contrast.js";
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
  tokenSection,
  tokenValue,
} from "./page-shared.js";
import { GAPS, type ExampleGroup } from "./specimen-examples.js";
import { MODES, type Mode, type TokenSet } from "./tokens.js";

const swatches = (set: TokenSet, mode: Mode) =>
  tokenSection(set.modes[mode], "color.").map((token) => {
    const value = escapeHtml(String(token.value));
    return `<div class="swatch-card">
      <span class="chip" style="background:${value};"></span>
      <div class="meta"><strong>${escapeHtml(token.path)}</strong><code>${value}</code></div>
    </div>`;
  });

const contrastRows = (rows: ContrastResult[], mode: Mode) =>
  rows
    .filter((row) => row.mode === mode)
    .map(
      (row) => `<tr>
        <td>${escapeHtml(`color.${row.fg}`)}</td>
        <td><code>${escapeHtml(row.fgValue)}</code></td>
        <td>${escapeHtml(backgroundLabel(row))}</td>
        <td><code>${escapeHtml(row.overValue ? `${row.bgValue} over ${row.overValue}` : row.bgValue)}</code></td>
        <td class="num">${row.ratio.toFixed(2)}</td>
        <td>&ge; ${row.min}</td>
        <td>${row.ratio >= row.min ? '<span class="pass">&#10003; pass</span>' : '<span class="fail">&#10007; fail</span>'}</td>
      </tr>`,
    );

const contrastSummary = (rows: ContrastResult[], mode: Mode) => {
  const modeRows = rows.filter((row) => row.mode === mode);
  const failing = modeRows.filter((row) => row.ratio < row.min).length;
  const lowest = Math.min(...modeRows.map((row) => row.ratio));
  return failing === 0
    ? `${modeRows.length} pairs pass &middot; lowest ${lowest.toFixed(2)}`
    : `${failing} of ${modeRows.length} pairs fail`;
};

const typeRows = (set: TokenSet) =>
  tokenSection(set.shared, "font.size.").map(
    (token) => `<tr>
      <th scope="row">${escapeHtml(token.path)}</th>
      <td><code>${escapeHtml(String(token.value))}</code></td>
      <td><span style="font-size: ${escapeHtml(String(token.value))}; line-height: 1.2;">The quick brown fox</span></td>
    </tr>`,
  );

const spacingRows = (set: TokenSet) =>
  tokenSection(set.shared, "spacing.").map(
    (token) => `<tr>
      <th scope="row">${escapeHtml(token.path)}</th>
      <td><code>${escapeHtml(String(token.value))}</code></td>
      <td><span class="spacing-sample" style="width:${escapeHtml(String(token.value))};"></span></td>
    </tr>`,
  );

const radiusRows = (set: TokenSet) =>
  tokenSection(set.shared, "radius.").map(
    (token) => `<tr>
      <th scope="row">${escapeHtml(token.path)}</th>
      <td><code>${escapeHtml(String(token.value))}</code></td>
      <td><span class="radius-sample" style="border-radius:${escapeHtml(String(token.value))};"></span></td>
    </tr>`,
  );

const motionRows = (set: TokenSet) =>
  tokenSection(set.shared, "motion.duration.").map(
    (token) => `<tr>
      <th scope="row">${escapeHtml(token.path)}</th>
      <td><code>${escapeHtml(String(token.value))}</code></td>
      <td><span class="motion-sample" style="transition-duration:${escapeHtml(String(token.value))}; transition-timing-function:${escapeHtml(tokenValue(set.shared, "motion.ease"))};"></span></td>
    </tr>`,
  );

const snippet = (title: string, shown: string, copied: string) => `<div class="snippet">
        <h3>${title}</h3>
        ${codeBox(title, shown, copied)}
      </div>`;

const gapRows = () =>
  GAPS.map(
    (gap) => `<tr>
        <td>${escapeHtml(gap.pattern)}</td>
        <td>${escapeHtml(gap.missing)}</td>
        <td>${escapeHtml(gap.fallback)}</td>
      </tr>`,
  );

/**
 * The specimen page. `controls` is the built dist/controls.js (D54), inlined in
 * <head> because Pages serves only docs/index.html (D15).
 */
export function specimenHtml(
  set: TokenSet,
  base: string,
  controls: string,
  groups: ExampleGroup[],
): string {
  if (/<\/script/i.test(controls))
    throw new Error(
      'dist/controls.js contains "</script", which would end its inline <script> in docs/index.html early.',
    );
  const shadow = tokenValue(set.shared, "shadow.raised");
  const major = set.version.split(".")[0] ?? "1";
  const contrast = measureContrast(set);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>@manjunathhk/design-tokens specimen</title>
  <link rel="icon" type="image/svg+xml" href="${favicon(set)}">
  <script>
${controls}
  </script>
  <style>
${banner(set.version)}
${tokenRules(set)}
${base}
${PAGE_SHARED_CSS}
  </style>
</head>
<body>
  <nav class="toc" aria-label="Sections">
    <strong>Token specimen</strong>
    <button type="button" class="icon-button menu-toggle" id="menu-toggle" aria-expanded="false" aria-controls="toc-links" aria-label="Sections" title="Sections">${MENU_ICON}</button>
    <div class="toc-links" id="toc-links">
      <a href="#usage">Use it</a>
      <a href="#colour">Colour</a>
      <a href="#in-use">In use</a>
      <a href="#gaps">Gaps</a>
      <a href="#type">Type</a>
      <a href="#spacing">Spacing</a>
      <a href="#radius">Radius</a>
      <a href="#shadow">Shadow</a>
      <a href="#motion">Motion</a>
    </div>
    ${themeControlsMarkup()}
  </nav>
  <main data-mk-container>
    <header class="stack">
      <h1>Token specimen</h1>
      <p class="lede">Version <code>${set.version}</code>. Every semantic token in both modes. The theme switch and width toggle are the shipped <code>controls.js</code>.</p>
    </header>

    <section class="stack" id="usage">
      <h2>Use it</h2>
      <p class="lede">Pick one way to load the tokens. Most sites want the CDN link.</p>
      ${snippet("CDN link", `&lt;link rel="stylesheet" href="https://design.manjunathhk.in/v${major}/index.css"&gt;`, `<link rel="stylesheet" href="https://design.manjunathhk.in/v${major}/index.css">`)}
      ${snippet("npm CSS import", "@import &quot;@manjunathhk/design-tokens/index.css&quot;;", '@import "@manjunathhk/design-tokens/index.css";')}
      ${snippet("Theme override", "&lt;html data-theme=&quot;dark&quot;&gt;&lt;/html&gt;", '<html data-theme="dark"></html>')}
    </section>

    <section class="stack" id="colour">
      <h2>Colour swatches and contrast ratios</h2>
      <p class="lede">Swatches show the emitted value. Each mode lists every foreground and background pair the contrast contract checks.</p>
      <div class="grid">
        ${MODES.map(
          (mode) => `<article class="stack">
            <h3>${modeTitle(mode)} swatches</h3>
            <div class="swatch-grid">${swatches(set, mode).join("")}</div>
          </article>`,
        ).join("")}
      </div>
      <div class="stack">
        ${MODES.map(
          (mode) => `<details>
            <summary>${modeTitle(mode)} contrast ratios<small>${contrastSummary(contrast, mode)}</small></summary>
            <div class="table-wrap"><table>
              <thead><tr><th>FG token</th><th>FG value</th><th>BG token</th><th>BG value</th><th class="num">Ratio</th><th>Rule</th><th>Result</th></tr></thead>
              <tbody>${contrastRows(contrast, mode).join("")}</tbody>
            </table></div>
          </details>`,
        ).join("")}
      </div>
    </section>

    <section class="stack" id="in-use">
      <h2>In use</h2>
      <p class="lede">Tokens working together. Each preview is its own page holding only the token rules, <code>base.css</code> and the snippets under it, so it shows what a site gets from <code>index.css</code> plus those snippets.</p>
      <p class="lede">Copy the HTML and the group CSS into a site and rename the <code>ex-</code> classes to suit it. Copied code belongs to that site: it is not part of the versioned package and carries no compatibility promise (D53).</p>
      ${groups.map((group) => groupBlock(set, base, groups, group)).join("\n    ")}
    </section>

    <section class="stack" id="gaps">
      <h2>Not yet expressible</h2>
      <p class="lede">Patterns the current tokens cannot draw directly. The examples use the fallback shown; adding the missing token is a separate decision.</p>
      <div class="table-wrap"><table>
        <thead><tr><th>Pattern</th><th>Missing token</th><th>Fallback in the examples</th></tr></thead>
        <tbody>${gapRows().join("")}</tbody>
      </table></div>
    </section>

    <section class="stack" id="type">
      <h2>Type scale</h2>
      <div class="table-wrap"><table>
        <thead><tr><th>Token</th><th>Value</th><th>Sample</th></tr></thead>
        <tbody>${typeRows(set).join("")}</tbody>
      </table></div>
    </section>

    <section class="stack" id="spacing">
      <h2>Spacing</h2>
      <div class="table-wrap"><table>
        <thead><tr><th>Token</th><th>Value</th><th>Sample</th></tr></thead>
        <tbody>${spacingRows(set).join("")}</tbody>
      </table></div>
    </section>

    <section class="stack" id="radius">
      <h2>Radius</h2>
      <div class="table-wrap"><table>
        <thead><tr><th>Token</th><th>Value</th><th>Sample</th></tr></thead>
        <tbody>${radiusRows(set).join("")}</tbody>
      </table></div>
    </section>

    <section class="stack" id="shadow">
      <h2>Shadow review (D7)</h2>
      <p><code>shadow.raised</code> = <code>${shadow}</code></p>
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

    <section class="stack" id="motion">
      <h2>Motion</h2>
      <p><code>motion.ease</code> = <code>${tokenValue(set.shared, "motion.ease")}</code> (hover samples)</p>
      <div class="table-wrap"><table>
        <thead><tr><th>Token</th><th>Value</th><th>Sample</th></tr></thead>
        <tbody>${motionRows(set).join("")}</tbody>
      </table></div>
    </section>
  </main>

  <script>
${PAGE_SHARED_SCRIPT}
  </script>
</body>
</html>
`;
}
