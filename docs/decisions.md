# Decisions

The rules in force for this repository, grouped by area. [AGENTS.md](../AGENTS.md)
is the contract and overrides this file; this file holds the detail behind it.

Each rule keeps the number it was first recorded under (`Dn`), so references
in code and tests still resolve. Numbers that no longer appear were superseded
or only recorded one-off history; that history is in git (`git log -p --
docs/decisions.md`, and `docs/brief.md` before #84).

A PR that changes a rule edits it here, in place, in the same PR. A new rule
takes the next free number.

---

## What this is

The single source of the colour scheme and visual foundations for all of
Manjunath's websites, which run on different stacks (Angular, WordPress,
static HTML, .NET Razor) and hosts. Two delivery channels:

- **npm**, `@manjunathhk/design-tokens`, for sites with a build step.
- **CDN**, Cloudflare R2 bucket `mk-design-cdn` behind
  `https://design.manjunathhk.in`, for sites that link a stylesheet:
  `/vMAJOR/` is the alias that follows the latest release of that major;
  `/vX.Y.Z/` is pinned and never changes.
- jsDelivr serving the npm package is the documented emergency fallback only,
  never a default.

Semantic versioning is what makes "change once, reflect everywhere" safe:
consumers on `@1` or `/v1/` receive every non-breaking change and never a
breaking one.

## Tokens

- **Format and tiers.** DTCG JSON (`$value`, `$type`, `$description`) under
  `tokens/`. Colour has two tiers: `tokens/primitive/color.json` holds raw
  values and is never emitted; `tokens/semantic/*.json` references them and is
  the only tier consumers see.
- **D1. Light and dark live in separate files**, `color.light.json` and
  `color.dark.json`, with the same keys. The build fails naming the token and
  file if one mode lacks a token the other has.
- **D4. Naming.** Every emitted property is `--mk-` kebab-case. Line height and
  letter spacing sit under `font` (`--mk-font-line-height-*`,
  `--mk-font-letter-spacing-*`); spacing is `--mk-spacing-N`; z-index is
  `--mk-z-index-*`.
- **D5. Non-colour tokens have no primitive tier.** Spacing, radius, type,
  motion and similar tokens hold raw values in the semantic tier.
- **D6. Colours with alpha are derived.** `accent-subtle`, `grid-line`,
  `selected-row`, `backdrop` and `caption-bar` reference a primitive and
  carry `$extensions["in.manjunathhk"].alpha`; a build transform emits
  `rgba()`, so `accent-subtle` follows `accent`.
- **Theme selection.** `tokens.css` emits light values on `:root`, dark values
  under `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }`
  and again on `:root[data-theme="dark"]`, each with `color-scheme`. A site
  forces a theme with `data-theme` on `<html>`; without it the OS decides.
- **Breakpoints** are emitted to JSON, JS and SCSS only, never as custom
  properties (they cannot be used in media queries).

### Values

- **D47. Colour palette.** Steel and orange (#64 shortlist) in light mode and
  Warm black and gold (#17 shortlist) in dark mode, selected by the owner on
  2026-12-05 from the exploration shortlist (`docs/preview/`). The values are
  hand-tuned, not Tailwind steps, and the primitives record them: `steel` (cool
  light neutrals from #64), `soot` (warm black dark neutrals from #17), `ember`
  (burnt orange light accent from #64), `gold` (dark gold accent from #17 and
  shared highlight), and the Tailwind `teal`, `yellow`, `orange`, `rose`, `red`
  and `blue` for status. Light mode uses `ember.700` for `accent` and
  `focus-ring`, dark mode `gold.400`; `accent-hover` is one step further from
  the page (`ember.800` in light, `gold.300` in dark). Status colours stay
  distinct from both accents: light uses rose 800 (`danger`, separated from
  burnt-orange `accent`), teal 800 (`success`), yellow 800 (`warning`) and blue
  700 (`info`); dark uses red 400 (`danger`), teal 400 (`success`), orange 400
  (`warning`, separated from gold `accent`) and blue 400 (`info`). Light
  `bg-subtle` is a
  darker step than `bg` and `surface` the lighter card step; in dark mode `bg`,
  `bg-subtle` and `surface` climb `soot.950`, `900`, `800`. `on-accent` and
  `on-danger` are `white` in light and `soot.950` in dark. `accent-subtle`
  follows `accent` at 14% alpha, `selected-row` is `accent` at 6%; `backdrop`
  is `text` at 35% in light and `bg` at 72% in dark; `caption-bar` is `bg` at
  90% (#145). `color.accent` is the accessible link/action role in both modes.
  The token files are the record of every current value.
- **D57. `highlight` is a second fill, never text.** `color.highlight` (`gold.400`)
  with `color.on-highlight` marks things such as tags, a diagram pulse or one
  accent band. It is not a second link colour and never carries body text;
  `on-highlight` on `highlight` is checked at 4.5:1 in both modes.
- **D2. `border-control` and `border-strong` are different roles.**
  `border-control` outlines controls and must meet 3:1; `border-strong` is a
  decorative rule with no contrast requirement.
- **D7. One `shadow.raised` for both modes.** A dark variant, if ever needed,
  is a MINOR addition; renaming or splitting the key is not allowed. Its
  `"color": "#00000066"` literal in `tokens/semantic/shadow.json` is
  intentional and single-sourced there, the only colour value outside
  `tokens/primitive/color.json`.
- **D48. Fonts.** Familjen Grotesk for `display`, Figtree for `sans` and
  Spline Sans Mono for `mono`. Weights: Familjen Grotesk and Figtree 400, 500,
  600, 700 and 400 italic; Spline Sans Mono 400, 500, 700 and 400 italic.
  Binaries come from the exactly pinned `@fontsource/familjen-grotesk`,
  `@fontsource/figtree` and `@fontsource/spline-sans-mono` devDependencies:
  Latin subset, woff2, `font-display: swap`, OFL texts in `dist/LICENSES/`.
  Add a weight only together with a token that uses it. Headlines are meant
  to be set at 400 or 500, with size and tight tracking carrying them.
- **D56. Fonts are served under role names.** `fonts.css` declares the faces
  as `MK Display`, `MK Sans` and `MK Mono` and the font tokens use only those
  names, so changing the typeface behind a role is a file change and never a
  token change. A test fails if `tokens.css` names a real font. 2.0.0 removed
  the old `Inter` and `JetBrains Mono` faces; a site that named them directly
  loads its own copy or uses the role tokens.
- **D49. Non-colour values** (spacing, layout, radius, breakpoints, motion,
  shadow, z-index) are unchanged from 1.0.0. Changing one needs the exact
  portfolio declaration from the owner, and is MINOR.
- **D60. Fluid type sizes use `clamp()` under `$type: "dimension"`.**
  `font.size.xl`, `2xl`, `3xl` and `display` in `tokens/semantic/font.json`
  hold `clamp(...)` expressions rather than static lengths. Style Dictionary 5
  passes these strings through verbatim (no dimension transform is configured
  in `src/tokens.ts`), whereas stricter DTCG validators may reject `clamp()`
  for `dimension`; treat this as intentional if tooling changes.

### Contrast contract

`src/contrast.ts`, in both modes, printed as a table in CI:

- 4.5:1 for `text`, `text-secondary`, `text-muted`, `danger`, `success`,
  `warning` and `info` against `bg`, `bg-subtle` and `surface`;
- 4.5:1 for `accent` against `bg` and `surface` (D52);
- 4.5:1 for `on-accent` against `accent` and `accent-hover`;
- 4.5:1 for `on-danger` against `danger`;
- 3:1 for `border-control` and `focus-ring` against `bg`, `bg-subtle` and
  `surface`;
- 4.5:1 for `text`, `text-secondary` and `text-muted` on `caption-bar` over
  pure black and pure white, and on `selected-row` over `bg` and `surface`;
- 4.5:1 for `accent` on `selected-row` over `surface` (D55).

- **D55. Translucent backgrounds are measured composited.** A contrast pair
  whose background has alpha names what it sits on (`over`: a colour token,
  or a `#rrggbb` literal), and the ratio is taken against the composite; a
  translucent background without `over` fails the build. A caption bar can
  sit on any image, so it is checked over the two extremes, `#000000` and
  `#ffffff`; every image colour composites to a point between them. Selected
  rows are checked over `bg` and `surface`. `accent` on `selected-row` is
  checked over `surface` only: over light `bg` it is 4.44:1, so a selected
  row that holds accent text sits on `surface` (owner decision, #145).
  `backdrop` carries no text and has no pair.

- **D52. The contract is WCAG 2.2 level AA, and nothing stricter.** The
  numbers are not ours: 4.5:1 is SC 1.4.3 Contrast (Minimum) for text below
  large size, and 3:1 is SC 1.4.11 Non-text Contrast for UI component
  boundaries and focus indicators. Ratios use the WCAG relative-luminance
  formula (https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio). We deliberately
  do not adopt level AAA (SC 1.4.6, 7:1) and we do not apply the 3:1 relaxation
  for large text (SC 1.4.3), because a token cannot know the size it is used
  at. `border` and `border-strong` are decorative, hence exempt (D2). `accent`
  is not checked on `bg-subtle` (owner decision, 2026-10-05): it marks
  actions, not text in subtle sections. To change any threshold, change this
  section and `src/contrast.ts` together; never loosen a number to make a
  colour pass without recording why here.

- **Tightest contrast headroom (2.1.0).** From `npm test`
  (`src/contrast.ts`) on the Steel/Ember (#64) and Soot/Gold (#17) palette,
  these pairs sit closest to the WCAG AA floor and are the first constraints
  hit by any neutral or status change (all pass under D52; no threshold is
  loosened):
  - **Light** (`color.bg-subtle` `#E1E1DD` and composited surfaces are
    tightest): `color.border-control` (`#74777C`) on `color.bg-subtle`
    (`3.43:1` vs `3:1`), `color.text-muted` (`#53565B`) on `color.caption-bar`
    over `#000000` (`5.07:1` vs `4.5:1`), `color.info` (`#1D4ED8`) on
    `color.bg-subtle` (`5.11:1` vs `4.5:1`), `color.warning` (`#854D0E`) on
    `color.bg-subtle` (`5.23:1` vs `4.5:1`), `color.accent` (`#A93E16`) on
    `color.bg` (`5.33:1` vs `4.5:1`), and `color.accent` on `color.selected-row`
    over `color.surface` (`5.38:1` vs `4.5:1`).
  - **Dark** (`color.surface` `#221E19` and composited surfaces are tightest):
    `color.border-control` (`#7E7568`) on `color.surface` (`3.65:1` vs `3:1`),
    `color.text-muted` (`#9A9288`) on `color.selected-row` over `color.surface`
    (`4.88:1` vs `4.5:1`), `color.text-muted` on `color.caption-bar` over
    `#ffffff` (`5.13:1` vs `4.5:1`), `color.text-muted` on `color.surface`
    (`5.40:1` vs `4.5:1`), `color.danger` (`#F87171`) on `color.surface`
    (`5.99:1` vs `4.5:1`), and `color.accent` (`#C9A45A`) on `color.selected-row`
    over `color.surface` (`6.37:1` vs `4.5:1`).

## Outputs

Every CSS, JS, `.mjs`, `.d.ts` and `.scss` output starts with a version
banner (`/*! @manjunathhk/design-tokens vX.Y.Z */`) and JSON has a `version`
field, so CDN verification can prove which version a URL serves. Fonts and
`LICENSES/*.txt` carry no version.

- **D8. `index.css` is concatenated**, not an `@import` chain: fonts, tokens
  and base in one request. `fonts.css`, `tokens.css` and `base.css` also ship
  separately. Font `url()` paths are relative to the CSS file, so the same
  files work from any CDN version folder, npm and jsDelivr.
- **D22. JSON and JS shape.** `tokens.json` is
  `{ version, light, dark, shared, breakpoints }`, each group flat and keyed by
  dotted path (`"color.accent"`). `tokens.mjs` exports the same five constants
  (ESM only); `tokens.d.ts` types values as `string` or `number`, never
  literals, so a value change never changes a type. The package root resolves
  to `tokens.mjs` (with `types`) and to `index.css` under `style`; every file
  has its own subpath export. Changing this shape is MAJOR.
- **D23, D38. `base.css` has zero specificity.** Every selector except
  `::selection` and `.mk-grid-bg` is wrapped in `:where()`. Pseudo-elements
  cannot sit inside `:where()`, so resets target them as
  `:where(*)::before, :where(*)::after`. Any site rule wins without
  `!important`. stylelint bans colour literals in `src/base.css`;
  `transparent` is allowed. It also sets reading defaults: `p` and `li` are
  capped at `65ch`, headings use `text-wrap: balance`, paragraphs
  `text-wrap: pretty`, and tables tabular numerals. Set `max-width: none` on
  an element to opt out.
- **D36. Shareable stylelint config** at `@manjunathhk/design-tokens/stylelint`
  bans `color-no-hex`, named colours and every colour function
  (`/^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)$/i`), including
  `color-mix()` with token arguments: derived colours belong in tokens.
  `transparent`, `currentcolor` and system colours stay allowed. A stricter
  rule is MAJOR, a looser one MINOR. `stylelint >=16` is an optional peer
  dependency.
- **D54. Site controls script.** The package ships one opt-in script,
  `controls.js` (`@manjunathhk/design-tokens/controls.js`, `/vX/controls.js`
  on the CDN), versioned with the tokens. It provides a three-state theme
  switch (System removes `data-theme`, so the OS decides; Light; Dark) and a
  Fit/Full width toggle. Limits:
  - **Opt-in.** A site that does not load it gets exactly what it gets today;
    no CSS depends on it. Adding it is MINOR.
  - **Declarative.** Sites mark native `<button>` elements with
    `data-mk-theme-choice="system|light|dark"` and `data-mk-width-toggle`,
    and supply the button contents (the package ships no icons). There is no
    programmable API and no global.
  - **Versioned API.** Attribute names and values, the localStorage keys
    (`mk-theme`, `mk-width`) and any events are covered by the API diff. A
    rename or removal is MAJOR. The diff reads the files, so every attribute
    value the script relies on is written in a form it reads (an attribute
    selector or a literal `setAttribute` value, D20/D45), and `mk-` string
    literals name storage keys only.
  - **No flash.** A classic (non-module), blocking script in `<head>` applies
    the saved choice before first paint; clicks are delegated from
    `document`, so buttons rendered later work. There is no inline snippet,
    so a strict CSP only needs to allow the CDN origin.
  - **Late buttons.** A `MutationObserver` on `<html>` sets the current
    `aria-pressed` on matching buttons as soon as they are parsed or
    rendered (Angular, WordPress blocks), so a site needs no API call.
  - **Source.** `src/controls.ts` (strict TypeScript, one IIFE so nothing
    leaks into the global scope) is transpiled by the build to ES2020, types
    stripped, with the version banner. If storage is missing or throws, the
    defaults apply and a choice lasts until the page is left.
  - **Works without JS.** The OS theme and the Fit width apply.
  - **Per origin.** Choices are stored in localStorage and do not carry
    across subdomains.
  - **Accessible.** `aria-pressed` stays in sync with the state and controls
    are keyboard operable, all covered by Playwright.
  - **Integrity.** Sites that require Subresource Integrity pin `/vX.Y.Z/`,
    because the `/vMAJOR/` alias changes content.
  - **Width hook.** `base.css` caps `[data-mk-container]` at
    `layout.container-max`; `data-mk-width="full"` on `<html>` removes the
    cap. The hook works without the script.

  No other runtime JavaScript is shipped; a new control needs its own
  decision. A page-loading overlay was considered and deferred (#104).

- **D11. Licence.** The package's own code is MIT; the fonts are SIL OFL 1.1.

## Build and tooling

- **D21. Style Dictionary 5**, run with `log.verbosity: "verbose"` so a failing
  transform still names the token, file and value, and `warnings: "error"` so
  any warning fails the build.
- **D13. TypeScript stays on 6.0** until typescript-eslint supports 7.
- **D37. Windows is a supported contributor environment.** `.gitattributes`
  forces LF; the npm pack test runs npm through a shell on Windows;
  `ci-windows` and `playwright-windows` run beside `ci` and `playwright`.
- **Node 26 LTS** (`.nvmrc`) is the contributor and CI toolchain. The
  published `engines` floor stays `>=24`: nothing shipped needs a newer Node,
  and raising it would break Yarn classic consumers on older Node.

## Tests

All run in CI on every PR (Linux and Windows) and again in `release.yml`.

- **Naming:** every emitted property matches `^--mk-[a-z0-9]+(-[a-z0-9]+)*$`;
  no primitive name and no breakpoint leaks into CSS. Primitive names are read
  from `tokens/primitive/color.json`, not hard-coded.
- **Parity:** light and dark define the same tokens (D1).
- **Snapshot** of `dist/tokens.css` and `tokens.json`, banner included, so the
  Release PR updates it with the version.
- **D24. Output checks** (exports map, banners, SCSS compile, `npm pack
--dry-run`, `controls.js` parsing as a classic script with the expected
  API-diff surface) live in `npm test`. The banner check walks `dist/` with
  the CDN verifier's own rule (`versionCheckFor` in `scripts/verify-cdn.ts`),
  so a versioned file without its banner fails `npm test`, never the release
  after the immutable pinned upload.
- **D20, D45. API diff** (`npm run api-diff`) is its own CI step because it
  needs the npm registry; its logic is unit-tested in `npm test`. It compares
  the build against npm `latest`: a removed or renamed CSS name or JSON key
  needs a MAJOR bump; an added token or changed value needs at least MINOR; a
  stricter stylelint config is MAJOR, a looser one MINOR. It also compares
  the site-controls surface (D54) of `dist/base.css` and `dist/controls.js`,
  file by file: `data-mk-*` attribute names; attribute values written as an
  attribute selector (`[data-mk-width="full"]`) or as
  `setAttribute("data-mk-width", "full")`; localStorage keys, which are the
  string literals starting with `mk-`; and event names passed to `new Event()`
  or `new CustomEvent()`. Comments are ignored. A removed or renamed item
  needs a MAJOR bump and an added one at least MINOR; the failure names the
  item and the file. A file missing from `latest` (such as `controls.js`
  before its first release) counts only as additions, and a published file
  missing from the build counts as removals. Doc and build-only changes are
  not checked. A PR whose change the diff calls MINOR or MAJOR, when
  `package.json` is not already at or past that bump, bumps `package.json`
  (and the version-banner snapshot) itself, so the diff passes on the PR and
  on `main`; its CHANGELOG entry stays under `Unreleased` for the Release PR.
- **D26. Cross-origin Playwright smoke test.** Local servers serve the fixture
  page and `dist/` on different ports, with and without
  `Access-Control-Allow-Origin: *`, so the test proves computed colours in
  light, dark and both `data-theme` overrides, that every font face loads
  cross-origin with CORS, and that it fails without it. The test servers strip
  `local()` sources from the CSS they serve, so a machine with Inter installed
  still fetches the woff2 files; both font tests assert the woff2 requests
  happen. `dist/` keeps its `local()` sources.
- **D27. Specimen.** `docs/index.html` is generated by the build (swatches,
  contrast ratios, token-in-use examples (D53), type scale, spacing, radius,
  motion, snippets), never committed; CI uploads it as a PR artifact for
  review.
- **D53. Token-in-use examples are specimen-only.** The specimen shows
  tokens working together (buttons, form fields, alerts and similar) so a
  palette or token change can be judged in context, not only as swatches.
  The limits that keep them from becoming a component library:
  - Each example group is a CSS file and one HTML file per example under
    `src/examples/<group>/`. The CSS uses only emitted `var(--mk-*)`
    properties (a test names the file and property otherwise) and no colour
    literal or colour function (stylelint, as for `base.css`). Classes start
    with `ex-` and never appear in `dist/` (tested).
  - Each example renders in its own `<iframe srcdoc>` holding only the token
    rules, `base.css`, its group CSS and its HTML, so a preview is what a
    site gets from `index.css` plus the snippet. Forced hover, focus and
    active copies are generated from the same CSS and are `inert`.
  - Examples meet the contrast contract in use, not only as token pairs: a
    Playwright check measures every visible text in every preview, live and
    forced, against its composited background at 4.5:1 in both modes.
    Disabled controls are exempt, as in WCAG 2.2.
  - Media queries in example CSS repeat breakpoint token values (custom
    properties cannot be used there); a test fails on any other value.
  - Every example has copy-paste snippets of its HTML and group CSS. Copied
    code belongs to the site that copies it: it is not part of the versioned
    API and carries no compatibility promise. Renaming the `ex-` classes on
    copy is expected.
  - Examples never invent a colour. A pattern the tokens cannot express is
    drawn with existing tokens and listed under "Not yet expressible" on the
    specimen; adding the missing token is a separate owner decision.
  - The specimen's theme switch and width toggle are the shipped controls
    (D54): the build inlines `dist/controls.js` in the page's `<head>`
    (Pages serves only `docs/index.html`, D15), the page includes
    `base.css`, and the markup uses `data-mk-theme-choice`,
    `data-mk-width-toggle` and `data-mk-container`, so the specimen
    exercises exactly what sites get, saved choices included (`mk-theme`,
    `mk-width`).
  - The specimen's own script (passing the theme to every preview frame,
    section menu, copy buttons, preview sizing) is not shipped and does not
    count as package runtime JavaScript. It adds no API to `controls.js`:
    it observes `data-theme` on `<html>` and copies it into each frame. The
    control icons are inline SVG in the specimen, not an icon package. Each copy button is a copy icon in the top-right
    corner of its code box. The favicon is an inline `data:` SVG (Pages
    serves only `docs/index.html`, D15): three bars on a tile, filled from
    `color.accent` and `color.on-accent`, light by default and dark under
    `prefers-color-scheme: dark`.

  This holds until a later decision changes the package scope.

- **D61. Dev-only theme playground.** `docs/playground.html` is generated by
  `npm run build` alongside the specimen (D27), gitignored, and **never
  shipped**: it is excluded from `dist/`, the npm package `files`, the CDN
  upload manifest, and GitHub Pages (`release.yml` stages only
  `docs/index.html`, D15). Its client script lives inside that page alone and
  adds no runtime to the package (D54). Pickers offer the approved primitives
  from `tokens/primitive/color.json`, full dev-only Tailwind scales, and an
  always-available colour wheel and hex input; any colour outside
  `tokens/primitive/color.json` is flagged "not approved by D47". The live
  contrast panel evaluates every
  pair in `src/contrast.ts` (D52, D55, D57) and surfaces the tightest
  headroom constraints (#139), and the export panel emits DTCG JSON for
  `tokens/primitive/color.json`, `tokens/semantic/color.light.json` and
  `tokens/semantic/color.dark.json` with `$description`s and `$extensions`
  alpha annotations (#144).

## Release and CDN

- **D14. GitHub Flow.** `main` is the only long-lived branch; work is on
  short-lived branches merged by PR. A fix for an older major, after a new one
  ships, goes on a `vN.x` branch cut from the last `vN` tag, only when needed.
- **D50. One tag per release, no release candidates.** A Release PR bumps
  `package.json` (unless a feature PR already did, D20/D45) and adds the
  `## [X.Y.Z]` CHANGELOG section; a human pushes
  `vX.Y.Z` on the merged commit. `release.yml`:
  1. rejects anything but a final `vX.Y.Z` tag that matches `package.json`,
     sits on `main` and has a CHANGELOG section, before any side effect;
  2. runs the full gate;
  3. uploads the pinned prefix and verifies it;
  4. publishes to npm;
  5. promotes to the alias, purges and verifies it;
  6. creates the GitHub Release;
  7. deploys the specimen.

  A failed run is rerun on the same tag. A pinned key that already holds
  identical content (ETag equals local MD5) is skipped and a differing one
  fails before anything is written; a version already on npm is skipped. A new
  version is needed only when the fix changes `dist/`. `promote.yml` still
  rejects pre-release input because the old rc prefixes remain in R2.

- **Pinned is immutable.** Nothing overwrites or deletes `/vX.Y.Z/`; only the
  alias `/vMAJOR/` is rewritten, by `release.yml` or `promote.yml`. Pinned
  objects carry `public, max-age=31536000, immutable`; alias objects
  `public, max-age=300, s-maxage=3600`. Every upload sets an explicit
  Content-Type.
- **D51. One way to write the alias.** `.github/actions/promote-alias` copies
  pinned to alias, purges those URLs on Cloudflare and verifies them; both
  `release.yml` and `promote.yml` use it, and neither carries its own copy.
- **D42. Alias writes are serialized** by the shared concurrency group
  `alias-update` in both workflows, with `cancel-in-progress: false`.
- **D43. One tested CDN verifier.** `scripts/verify-cdn.ts` checks, for every
  manifest entry: status, Content-Type and the pinned or alias Cache-Control;
  the version of every file that carries one (the banner for the manifest
  version in every `.css`, `.js`, `.mjs`, `.d.ts` and `.scss` file; a parsed
  `version` equal to it in every `.json` file); and for every font
  `Access-Control-Allow-Origin: *`, requested with an
  `Origin` header the way a browser does. `*` matches `docs/r2-cors.json`;
  change both together. A `dist/` file whose extension has no Content-Type in
  `scripts/upload-manifest.ts` fails the release before any upload.
- **D41. `promote.yml` input** reaches the workflow only as an env value and is
  validated by `scripts/promote-version.ts` (final `X.Y.Z` only) before any
  storage or purge step.
- **D32, D40. Heredoc scripts with arguments use the `-` stdin sentinel**
  (`node --input-type=module - "$ARG" <<'NODE'`, `npx tsx - "$ARG" <<'TSX'`).
  Without it, Node and tsx treat the first argument as the script path, and
  the heredoc never runs.
- **D62. Bare CDN hostname redirects to the specimen.** A Cloudflare
  Redirect Rule sends only `/` on `design.manjunathhk.in` to the GitHub Pages
  specimen with a 302. The hostname stays the R2 custom domain, so it is never
  CNAMEd to GitHub Pages and no other path redirects. The rule lives in the
  dashboard; setup is in `docs/cdn.md`.
- **D10. npm trusted publishing (OIDC).** No npm token exists; provenance is
  automatic. Setup is in `docs/cdn.md`.
- **D15, D34. Specimen on GitHub Pages** is deployed by the `pages` job in
  `release.yml`, which `needs` the release job, so only a fully successful
  release publishes it. Only `docs/index.html` is served, never the rest of
  `docs/`.
- **D30. `/release` automation boundary.** An agent may check the requested
  bump against the diff and propose a correction, draft the Release PR, run
  read-only verification, and dispatch `promote.yml` (which uses its own
  secrets). Pushing the tag, running `npm publish` directly and handling R2 or
  Cloudflare credentials stay human. A tag pushed with a workflow's
  `GITHUB_TOKEN` would not trigger `release.yml` anyway.
- **D18. No release-bot automation.** Versions and CHANGELOG entries are
  written in the Release PR. release-please was rejected: its bot creates
  tags, infers bumps from commit types instead of the emitted-token contract,
  and publishes before the CDN is verified.
- **D59. Workflow supply-chain pins.** Every third-party action in
  `.github/workflows/*.yml` and `.github/actions/**/action.yml` is pinned by
  full 40-character commit SHA with an inline comment naming the resolving tag,
  so an upstream tag cannot be moved under CI or release credentials (#137).
  `actionlint` in `ci.yml` downloads a pinned release tarball and verifies its
  SHA-256 checksum rather than piping an unpinned branch script to bash.
  Review and refresh pins quarterly or on security advisories.

## Working on the repo

- **D16. One GitHub issue per unit of work.** The issue body stands alone
  (scope, acceptance criteria); its PR closes it.
- **D19. Agent procedure lives in `docs/workflow/`.**
  `implement-issue.md` and `release.md` are tool-agnostic; the Claude Code
  skills in `.claude/skills/` are thin wrappers around them. They guide
  contributors and are never shipped. Claude Code is the only agent tooling
  maintained (D58).
- **D58. Simplified in #84.** Copilot instructions, the `.agents/` skill, the
  original brief, the IBM telemetry setting, the unused
  `compare-versions.ts` and the separate `pages.yml` are gone. This file
  became a statement of the rules in force rather than an append-only log.
