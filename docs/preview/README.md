# Palette and type exploration (December 2026)

Reference material from the palette and font rethink that moved the tokens off
amber on stone and Inter. **Nothing here is shipped, built, tested or read by
the build.** The package, the specimen and `dist/` never include it, and it
carries no compatibility promise. Open the HTML files from inside this folder
so the relative `fonts/` paths resolve.

## Outcome

- **Chosen:** Clay and pine, with a new `highlight` / `on-highlight` colour
  role and `success` moved from green to teal so it stays distinct from the
  pine accent. Fonts: Familjen Grotesk (display), Figtree (sans), Spline Sans
  Mono (mono). Released as 2.0.0 (a deliberate MAJOR).
- **Status:** implemented in 2.0.0 (D47, D48, D56, D57 in `docs/decisions.md`),
  with fonts served under the role names `MK Display`, `MK Sans` and
  `MK Mono`. The values in `tokens/` are the record; this folder is history
  and its hand-tuned values may differ slightly from the shipped ones.

## Files

| File           | What it is                                                                                                                                                                                                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gallery.html` | 64 palettes from the MIT-licensed taste-skill library (github.com/Leonxlnx/taste-skill, `library/palettes.json`) on one mini page, filterable by family. Numbers match the library order. Contrast is not checked.                                                                                         |
| `index.html`   | A sample site (hero with token pipeline diagram, feature section, writing rows, project tiles, closing band) and a tokens view (swatches, live contrast table, status messages, form, type) for four shortlisted directions, light and dark. Values are hand-tuned for this page, not read from `tokens/`. |
| `fonts/`       | Latin woff2 files, weights 400 and 500, from the `@fontsource` packages for Familjen Grotesk, Figtree and Spline Sans Mono (SIL OFL 1.1).                                                                                                                                                                  |

## Owner picks that drove the shortlist

- Liked gallery 3, 17, 42, 58, 61, 64: warm, tinted earth grounds with one
  grounded accent and a visibly darker step for sections.
- Disliked gallery 33 to 39 and 43 to 45: saturated single-colour fields and
  loud primaries. An earlier sample with a full-colour accent band and
  saturated tiles was rejected for the same reason.

## Shortlist values

Every pair below passes the D52 contrast contract (4.5:1 text, accent and
`on-accent`; 3:1 `border-control` and `focus-ring`) on `bg`, `bg-subtle` and
`surface`, with `accent` also checked on `bg-subtle`. `surface` is the lighter
card step; `bg-subtle` is the darker section step. The status colours are the current Tailwind values, except light `success`
(green 800, which clears the tinted subtle grounds). The preview pages still
draw `success` in green in every direction. In the chosen direction it is
planned to move to teal: teal-800 `#115E59` in light (5.4:1 on `bg-subtle`)
and teal-400 `#2DD4BF` in dark; both checked.

### Rose grey and green (gallery 3)

| Role             | Light     | Dark      |
| ---------------- | --------- | --------- |
| `bg`             | `#EBE5E3` | `#1A1614` |
| `bg-subtle`      | `#E1DAD7` | `#231D1B` |
| `surface`        | `#F8F5F4` | `#2E2623` |
| `text`           | `#2B2622` | `#F2ECE9` |
| `text-secondary` | `#483F3A` | `#D2C8C3` |
| `text-muted`     | `#5E544E` | `#A3978F` |
| `border`         | `#CFC6C2` | `#413733` |
| `border-control` | `#7A6F69` | `#85766E` |
| `accent`         | `#0B6E3C` | `#4FCB83` |
| `accent-hover`   | `#085A30` | `#7BDBA2` |
| `on-accent`      | `#FFFFFF` | `#1A1614` |
| `focus-ring`     | `#0B6E3C` | `#4FCB83` |
| `highlight`      | `#C9A45A` | `#C9A45A` |
| `on-highlight`   | `#2B2622` | `#1A1614` |
| `danger`         | `#B91C1C` | `#F87171` |
| `success`        | `#166534` | `#4ADE80` |
| `warning`        | `#854D0E` | `#FB923C` |
| `info`           | `#1D4ED8` | `#60A5FA` |
| `on-danger`      | `#FFFFFF` | `#0F0F0F` |

### Clay and pine (gallery 61) - CHOSEN

| Role             | Light     | Dark      |
| ---------------- | --------- | --------- |
| `bg`             | `#EFE9E0` | `#11150F` |
| `bg-subtle`      | `#E2D9CB` | `#1A1F17` |
| `surface`        | `#FAF7F2` | `#242B20` |
| `text`           | `#22261F` | `#EEEBE2` |
| `text-secondary` | `#3E4238` | `#CBC9BC` |
| `text-muted`     | `#575A50` | `#9A9D8E` |
| `border`         | `#D0C6B6` | `#343B2F` |
| `border-control` | `#7A7A6C` | `#7C8470` |
| `accent`         | `#2E5B44` | `#8CC7A0` |
| `accent-hover`   | `#234733` | `#AFDABD` |
| `on-accent`      | `#FFFFFF` | `#11150F` |
| `focus-ring`     | `#2E5B44` | `#8CC7A0` |
| `highlight`      | `#B8892F` | `#D4AA55` |
| `on-highlight`   | `#22261F` | `#11150F` |
| `danger`         | `#B91C1C` | `#F87171` |
| `success`        | `#166534` | `#4ADE80` |
| `warning`        | `#854D0E` | `#FB923C` |
| `info`           | `#1D4ED8` | `#60A5FA` |
| `on-danger`      | `#FFFFFF` | `#0F0F0F` |

### Warm black and gold (gallery 17)

| Role             | Light     | Dark      |
| ---------------- | --------- | --------- |
| `bg`             | `#F4EFE6` | `#0C0A08` |
| `bg-subtle`      | `#E8E0D2` | `#181512` |
| `surface`        | `#FBF8F2` | `#221E19` |
| `text`           | `#1E1A14` | `#F5F1EA` |
| `text-secondary` | `#403A31` | `#D0C9BE` |
| `text-muted`     | `#5C5448` | `#9A9288` |
| `border`         | `#D6CCBA` | `#2E2923` |
| `border-control` | `#7E7464` | `#7E7568` |
| `accent`         | `#7A5410` | `#C9A45A` |
| `accent-hover`   | `#5F410B` | `#DDBB78` |
| `on-accent`      | `#FFFFFF` | `#0C0A08` |
| `focus-ring`     | `#7A5410` | `#C9A45A` |
| `highlight`      | `#C9A45A` | `#C9A45A` |
| `on-highlight`   | `#1E1A14` | `#0C0A08` |
| `danger`         | `#B91C1C` | `#F87171` |
| `success`        | `#166534` | `#4ADE80` |
| `warning`        | `#854D0E` | `#FB923C` |
| `info`           | `#1D4ED8` | `#60A5FA` |
| `on-danger`      | `#FFFFFF` | `#0F0F0F` |

### Steel and orange (gallery 64)

| Role             | Light     | Dark      |
| ---------------- | --------- | --------- |
| `bg`             | `#EEEEEB` | `#131416` |
| `bg-subtle`      | `#E1E1DD` | `#1B1C1F` |
| `surface`        | `#F9F9F7` | `#25272A` |
| `text`           | `#1C1D1F` | `#EEEEEB` |
| `text-secondary` | `#3A3C40` | `#C8C9CC` |
| `text-muted`     | `#53565B` | `#97999E` |
| `border`         | `#CFCFCA` | `#33353A` |
| `border-control` | `#74777C` | `#7A7D83` |
| `accent`         | `#A93E16` | `#F0793F` |
| `accent-hover`   | `#8A3112` | `#F59A6C` |
| `on-accent`      | `#FFFFFF` | `#131416` |
| `focus-ring`     | `#A93E16` | `#F0793F` |
| `highlight`      | `#C2501B` | `#F0793F` |
| `on-highlight`   | `#FFFFFF` | `#131416` |
| `danger`         | `#B91C1C` | `#F87171` |
| `success`        | `#166534` | `#4ADE80` |
| `warning`        | `#854D0E` | `#FB923C` |
| `info`           | `#1D4ED8` | `#60A5FA` |
| `on-danger`      | `#FFFFFF` | `#0F0F0F` |

## Caveats

- Teal `success` and the pine accent are both greens. They differ in lightness
  and saturation, and D47 already forbids relying on colour alone for state.
- The sample page's inverse blocks (code panel, dark tile, closing band) use
  the `text` and `bg` tokens, so they flip to light in dark mode.
- Fonts in `fonts/` are for this preview only. The package gets them from
  pinned `@fontsource` devDependencies (D48).
