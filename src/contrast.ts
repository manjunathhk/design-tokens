import { MODES, type Mode, type Token, type TokenSet } from "./tokens.js";

const BACKGROUNDS = ["bg", "bg-subtle", "surface"] as const;
const TEXT = [
  "text",
  "text-secondary",
  "text-muted",
  "danger",
  "success",
  "warning",
  "info",
] as const;
// D52: accent is not required on bg-subtle; it is an action colour, not section text.
const ACCENT_BACKGROUNDS = ["bg", "surface"] as const;
// D2: border-control, not border-strong, carries the 3:1 non-text rule.
const NON_TEXT = ["border-control", "focus-ring"] as const;
// D55: neutral text on translucent fills, measured over what the fill sits on.
const NEUTRAL_TEXT = ["text", "text-secondary", "text-muted"] as const;
// The two extremes an image under a caption bar can reach.
const IMAGE_EXTREMES = ["#000000", "#ffffff"] as const;
// D55: selected rows sit on bg or surface; accent only on surface (4.44:1 on bg in light).
const SELECTED_ROW_UNDER = ["bg", "surface"] as const;

export interface ContrastPair {
  fg: string;
  bg: string;
  /** What a translucent bg is composited over: a colour token name or a "#rrggbb" literal. */
  over?: string;
  min: number;
}

export const CONTRAST_PAIRS: ContrastPair[] = [
  ...TEXT.flatMap((fg) => BACKGROUNDS.map((bg) => ({ fg, bg, min: 4.5 }))),
  ...ACCENT_BACKGROUNDS.map((bg) => ({ fg: "accent", bg, min: 4.5 })),
  { fg: "on-accent", bg: "accent", min: 4.5 },
  { fg: "on-accent", bg: "accent-hover", min: 4.5 },
  { fg: "on-danger", bg: "danger", min: 4.5 },
  { fg: "on-highlight", bg: "highlight", min: 4.5 },
  ...NON_TEXT.flatMap((fg) => BACKGROUNDS.map((bg) => ({ fg, bg, min: 3 }))),
  ...NEUTRAL_TEXT.flatMap((fg) =>
    IMAGE_EXTREMES.map((over) => ({ fg, bg: "caption-bar", over, min: 4.5 })),
  ),
  ...NEUTRAL_TEXT.flatMap((fg) =>
    SELECTED_ROW_UNDER.map((over) => ({ fg, bg: "selected-row", over, min: 4.5 })),
  ),
  { fg: "accent", bg: "selected-row", over: "surface", min: 4.5 },
];

/** "color.caption-bar over #000000", "color.selected-row over color.bg" or "color.bg". */
export function backgroundLabel(pair: Pick<ContrastPair, "bg" | "over">): string {
  if (pair.over === undefined) return `color.${pair.bg}`;
  const under = pair.over.startsWith("#") ? pair.over : `color.${pair.over}`;
  return `color.${pair.bg} over ${under}`;
}

type Rgba = [number, number, number, number];

function parse(value: string, label: string, mode: Mode): Rgba {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  if (hex) {
    const [r = 0, g = 0, b = 0] = hex.slice(1).map((c) => parseInt(c, 16));
    return [r, g, b, 1];
  }
  const rgba = /^rgba\((\d+), (\d+), (\d+), (0|1|0?\.\d+)\)$/.exec(value);
  if (rgba) {
    const [r = 0, g = 0, b = 0, a = 1] = rgba.slice(1).map(Number);
    return [r, g, b, a];
  }
  throw new Error(
    `${label} (${mode}) is "${value}"; contrast needs a 6-digit hex colour or rgba(r, g, b, a).`,
  );
}

function luminance([r, g, b]: Rgba): number {
  const [lr = 0, lg = 0, lb = 0] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function colour(tokens: Token[], name: string, mode: Mode): string {
  const token = tokens.find((t) => t.path === `color.${name}`);
  if (!token) throw new Error(`color.${name} is missing from the ${mode} token set.`);
  return String(token.value);
}

function opaque(value: string, label: string, mode: Mode, role: string): Rgba {
  const c = parse(value, label, mode);
  if (c[3] !== 1) {
    throw new Error(`${label} (${mode}) is "${value}"; ${role} must be opaque.`);
  }
  return c;
}

export interface ContrastResult extends ContrastPair {
  mode: Mode;
  fgValue: string;
  bgValue: string;
  /** The value of `over` in this mode, when bg is composited. */
  overValue?: string;
  ratio: number;
}

export function measureContrast(set: TokenSet): ContrastResult[] {
  return MODES.flatMap((mode) =>
    CONTRAST_PAIRS.map((pair) => {
      const tokens = set.modes[mode];
      const fgValue = colour(tokens, pair.fg, mode);
      const bgValue = colour(tokens, pair.bg, mode);
      const fg = opaque(fgValue, `color.${pair.fg}`, mode, "a foreground");
      let bg = parse(bgValue, `color.${pair.bg}`, mode);
      let overValue: string | undefined;
      if (pair.over !== undefined) {
        const label = pair.over.startsWith("#") ? pair.over : `color.${pair.over}`;
        overValue = pair.over.startsWith("#") ? pair.over : colour(tokens, pair.over, mode);
        const under = opaque(overValue, label, mode, `what ${backgroundLabel(pair)} sits on`);
        const top = bg;
        const mix = (i: 0 | 1 | 2) => top[i] * top[3] + under[i] * (1 - top[3]);
        bg = [mix(0), mix(1), mix(2), 1];
      } else if (bg[3] !== 1) {
        throw new Error(
          `color.${pair.bg} (${mode}) is "${bgValue}"; a translucent background needs "over" in its contrast pair.`,
        );
      }
      const l1 = luminance(fg);
      const l2 = luminance(bg);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      return overValue === undefined
        ? { ...pair, mode, fgValue, bgValue, ratio }
        : { ...pair, mode, fgValue, bgValue, overValue, ratio };
    }),
  );
}
