# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [2.1.1] - 2026-12-06

### Changed

- Specimen & playground: replace the static width arrows and monitor system
  icon with state-swapping reading-frame width icons, a half-contrast system
  icon, refined sun/moon strokes, and cleaner segmented-pill spacing
  (#167, #168).

## [2.1.0] - 2026-12-05

Replaces Clay and Pine with Steel and orange (light) and Warm black and gold
(dark); no token is added, removed, or renamed (MINOR).

### Changed

- Palette: Steel and orange (#64 shortlist in `docs/preview/README.md`) in light
  mode and Warm black and gold (#17 shortlist in `docs/preview/README.md`) in
  dark mode replace Clay and Pine (D47); light `danger` moves to `rose.800`
  (`#9F1239`) so destructive actions stay distinct from the burnt-orange light
  accent, while dark `danger` stays `red.400` (`#F87171`). No token names
  changed; all contrast pairs pass (#164, #165).
- `controls.js`: filter `MutationObserver` `addedNodes` for
  `[data-mk-theme-choice]` and `[data-mk-width-toggle]` before syncing
  `aria-pressed` (#141).

### Documentation & tooling

- Add dev-only theme playground (`docs/playground.html`, never shipped) with
  live contrast headroom and DTCG JSON export (D61, #144, #163).
- Pin third-party workflow actions by commit SHA, verify `actionlint` checksum,
  and parse the shareable stylelint config without `Function()` (#137, #157).

## [2.0.0] - 2026-12-02

New palette (clay and pine) and new fonts. **MAJOR on purpose:** no token is
removed or renamed, and the API diff would accept MINOR, but every site's look
changes, so it ships as 2.0.0 and `/v1/` stays on amber until each site moves.

### Added

- `color.highlight` and `color.on-highlight` (`--mk-color-highlight`,
  `--mk-color-on-highlight`): a secondary fill for marks, tags and one accent
  band, with the text colour that sits on it (4.5:1). Light `#B8892F` and
  `#22261F`; dark `#D4AA55` and `#11150F`.
- `fonts.css` declares `MK Display`, `MK Sans` and `MK Mono`. Sites use the
  role tokens and never see the real font names.

### Changed

- Palette: clay and pine replaces amber on stone. Every colour token has a
  new value in light and dark (see `tokens/semantic/`); `success` is teal
  instead of green so it stays distinct from the pine accent. All contrast
  pairs still pass.
- `--mk-font-family-display` is now `MK Display` (Familjen Grotesk),
  `--mk-font-family-sans` is `MK Sans` (Figtree) and
  `--mk-font-family-mono` is `MK Mono` (Spline Sans Mono). Previously
  Inter and JetBrains Mono.

### Removed

- The `Inter` and `JetBrains Mono` `@font-face` rules, their woff2 files and
  OFL texts. A site that wrote `font-family: Inter` itself must load its own
  copy or switch to `var(--mk-font-family-sans)`.

## [1.7.0] - 2026-11-29

Adds three colour tokens; nothing is removed, renamed or changed (MINOR).

### Added

- `color.selected-row` (`--mk-color-selected-row`): selected rows in lists
  and tables, `accent` at 6% alpha (`rgba(180, 83, 9, 0.06)` in light,
  `rgba(251, 191, 36, 0.06)` in dark). `text`, `text-secondary` and
  `text-muted` are checked at 4.5:1 on it over `bg` and `surface`, and
  `accent` over `surface` (#145).
- `color.backdrop` (`--mk-color-backdrop`): the backdrop that dims the page
  behind a modal dialog, `text` at 35% in light (`rgba(28, 25, 23, 0.35)`)
  and `bg` at 72% in dark (`rgba(12, 10, 9, 0.72)`) (#145).
- `color.caption-bar` (`--mk-color-caption-bar`): a caption bar over an
  image, `bg` at 90% (`rgba(250, 250, 249, 0.9)` in light,
  `rgba(12, 10, 9, 0.9)` in dark). `text`, `text-secondary` and
  `text-muted` are checked at 4.5:1 on it over pure black and pure white
  (#145).

### Documentation

- The contrast contract measures translucent backgrounds composited over
  what they sit on, and the specimen's contrast tables show both (D55).
- The specimen's dialog example dims the page with `color.backdrop`, and
  "Dialog backdrop" leaves "Not yet expressible" (#145).

## [1.6.0] - 2026-10-09

Adds the opt-in `controls.js` script and a `base.css` width hook; no token
is added, removed, renamed or changed (MINOR).

### Added

- `base.css` caps any element marked `data-mk-container` at
  `layout.container-max` and centres it (Fit); `data-mk-width="full"` on
  `<html>` removes the cap (Full). Both rules have zero specificity and need
  no JavaScript (D54, #115). MINOR.
- `controls.js` (`@manjunathhk/design-tokens/controls.js`, `/v1/controls.js`
  on the CDN), an opt-in classic script for `<head>`. Buttons marked
  `data-mk-theme-choice="system|light|dark"` switch the theme (System removes
  `data-theme`) and a button marked `data-mk-width-toggle` switches Fit and
  Full. The choices are stored under `mk-theme` and `mk-width` and applied
  before first paint, and `aria-pressed` stays in sync, including on buttons
  rendered later. No globals, no API; without storage the defaults apply
  (D54, #117). MINOR.

### Documentation

- The specimen's theme switch and width toggle are now the shipped
  `controls.js`, inlined in the page, and the page uses the `base.css` width
  hook. The specimen's own saved choices (`mk-specimen-theme`,
  `mk-specimen-layout`) are gone, so specimen viewers pick their theme and
  width once more. The specimen only; nothing in the package changes (#119).
- The README has a Site controls section: the `controls.js` hooks with
  copy-paste markup, loading it as a blocking script in `<head>` (no `defer`,
  `async` or `type="module"`), pinning `/vX.Y.Z/` for Subresource Integrity,
  where the tag goes on static HTML, WordPress, .NET Razor and Angular (never
  the `scripts` array of `angular.json`), per-origin storage, and the
  `script-src` CSP directive (D54, #120).

### Release pipeline

- The CDN serves `controls.js` as `text/javascript`, and the CDN check
  verifies the version banner of every `.js` file as well as `index.css`
  (#118, D43).
- The API diff also compares the site-controls surface of `base.css` and
  `controls.js` against npm `latest`: `data-mk-*` attribute names and
  values, `mk-*` storage keys and event names. A removal or rename is MAJOR,
  an addition MINOR (#116, D20, D45).
- When names are only added, the API diff now lists the added tokens and
  asks for MINOR, instead of reporting a missing removal as MAJOR (#125).

## [1.5.1] - 2026-10-09

Specimen changes only; no token is added, removed, renamed or changed, and
the package differs from 1.5.0 only in its version (PATCH).

### Documentation

- The specimen's top bar has a sun/moon icon theme toggle, a full-width
  toggle that is remembered across reloads, and a section menu that collapses
  behind a menu button at `breakpoint.md` (900px) and below. The specimen
  only; nothing in the package changes (#102).
- The specimen's copy buttons are a copy icon in the top-right corner of
  each code box; it turns into a check mark once the code is copied. The
  specimen only; nothing in the package changes (#105).
- The specimen has a favicon: three bars on a tile, coloured from
  `color.accent` and `color.on-accent`, with a dark version under
  `prefers-color-scheme: dark`. The specimen only; nothing in the package
  changes (#107).
- The specimen's theme toggle is a three-way switch: System, Light and Dark.
  System follows the OS; the choice is remembered across reloads. The
  specimen only; nothing in the package changes (#109).
- The specimen's "In use" section has a loading example under Feedback: a
  spinner beside words that say what is loading, and a pulsing skeleton
  card. Under reduced motion both stop and the words carry the state. The
  specimen only; nothing in the package changes (#111).

## [1.5.0] - 2026-10-07

Adds tokens; nothing is removed, renamed or changed (MINOR).

### Added

- `color.accent-hover` (`--mk-color-accent-hover`): accent fills on hover,
  `amber.800` in light and `amber.300` in dark, with `on-accent` checked at
  4.5:1 against it (#100).
- `color.on-danger` (`--mk-color-on-danger`): text and icons on `danger`
  fills, white in light and `stone.900` in dark, checked at 4.5:1 against
  `danger` (#100).

### Documentation

- The specimen has an "In use" section: actions, forms, feedback, content,
  navigation and overlay examples and a mock page, each in an isolated
  preview with forced hover, focus and pressed states and copy-paste HTML
  and CSS snippets. The examples are specimen-only, not part of the package,
  and carry no compatibility promise (D53; #97, #98).
- A "Not yet expressible" list on the specimen records patterns the tokens
  cannot draw yet and the fallback the examples use.

## [1.4.0] - 2026-10-07

Adds a token and changes values; nothing is removed or renamed (MINOR).

### Added

- `color.info` (`--mk-color-info`) in both modes, with the same contrast
  checks as `danger`, `success` and `warning`.

### Changed

- Colour palette moves to warm stone greys with Tailwind amber, green,
  yellow, orange, red and blue (D47). `success`, `warning` and `danger` are
  now distinct hues; `border` is a solid stone tone, not a translucent tint.
- Reading defaults in `base.css`: `65ch` measure for `p` and `li`, balanced
  headings, pretty-wrapped paragraphs, tabular numerals in tables (D23).
- Dark `surface` is `stone.800` (`#292524`), lighter than the `stone.900`
  `bg-subtle`, so cards separate from subtle sections.

### Documentation

- The specimen page has a sticky section nav, swatch cards, collapsible
  contrast tables with pass/fail results, copyable usage snippets at the top,
  a light/dark toggle, and no horizontal overflow from 320px up (#93).

## [1.3.0] - 2026-10-05

Token values change; no token is added, removed or renamed (MINOR).

### Changed

- Colour palette is now amber on warm off-white (light) and navy-black
  (dark), replacing the brown/copper palette (D47). Light mode has a real
  text hierarchy (`text`, `text-secondary`, `text-muted` are distinct), and
  `border` is now a translucent tint in both modes (#89).

### Documentation

- `docs/cdn.md`: the Cloudflare Cache Rule must set Browser TTL to
  "Respect origin TTL"; left unset, Cloudflare serves the `/vMAJOR/` alias
  with a 4-hour browser cache instead of 5 minutes (#87).

## [1.2.0] - 2026-10-05

Token values change; no token is added, removed or renamed, so `@1` and
`/v1/` consumers receive this automatically.

### Changed

- Colour palette now follows the portfolio's light and dark themes (#59,
  D47). 17 light and 16 dark colour values change. In light mode, `text`,
  `text-secondary`, `text-muted`, `accent`, `border-control`, `focus-ring`,
  `success` and `warning` all use `#56453F` so every pair passes the
  contrast contract.
- Fonts: Inter (`font.family.sans`, `display`) and JetBrains Mono
  (`font.family.mono`) replace IBM Plex, self-hosted, Latin subset,
  `font-display: swap` (#60, D48). `fonts.css` no longer declares any
  IBM Plex face; a site that names "IBM Plex" directly instead of using the
  tokens falls back to its next font. Pinned older CDN versions are
  unchanged.

### Fixed

- `base.css`: the box-sizing reset and reduced-motion rules now also reach
  `::before` and `::after`, still with the lowest specificity (#49, D38).

### Release pipeline

- One final `vX.Y.Z` tag per release; release candidates and the npm
  `next` dist-tag are retired. A failed release run can be rerun on the
  same tag (#82, D50).
- CDN verification checks every font's CORS header and the Cache-Control
  policy on every file (#55, D43).
- The rollback workflow builds its manifest correctly (#50), accepts only
  final versions (#51), and never writes the alias concurrently with a
  release (#52).
- The API diff enforces MINOR for value changes and the stylelint config
  versioning policy (#53, D45).

### Repository

- Windows is a supported contributor environment (#54, D37).
- Simplified: the specimen deploy is a job in `release.yml`, alias
  promotion is one shared action, `docs/decisions.md` lists only the rules
  in force, and the Copilot files are removed (#84, D51, D58).

## [1.1.0] - 2026-09-25

### Added

- Shareable stylelint config at `@manjunathhk/design-tokens/stylelint`
  that bans hex, named and functional colour values so consumers use
  `--mk-` tokens instead. `stylelint >=16` is an optional peer dependency
  (#45, D36).

### Fixed

- Release and promote workflows: pinned/alias CDN verification and the
  GitHub Release notes step now actually execute (#40, D32).

### Changed

- GitHub Pages publishes only the specimen page, not the whole `docs/`
  folder (#44, D34).

### Documentation

- First-ever npm publish bootstrap runbook (#41, D33).
- CI deprecation-warning closure and npm install-scripts policy (#46, D35).

## [1.0.0] - 2026-09-25

- Initial stable release.
