import { readFileSync } from "node:fs";
import { type Mode, type TokenSet } from "./tokens.js";

const PRIMITIVE_FILE = "tokens/primitive/color.json";
const semanticFile = (mode: Mode) => `tokens/semantic/color.${mode}.json`;
const EXTENSION = "in.manjunathhk";

const HEX_RE = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const REF_RE = /^\{(color\.[^}]+)\}$/;

/** Full Tailwind CSS scales for dev-only playground exploration (never shipped). */
export const TAILWIND_SCALE_HEX: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  slate: {
    "50": "#F8FAFC",
    "100": "#F1F5F9",
    "200": "#E2E8F0",
    "300": "#CBD5E1",
    "400": "#94A3B8",
    "500": "#64748B",
    "600": "#475569",
    "700": "#334155",
    "800": "#1E293B",
    "900": "#0F172A",
    "950": "#020617",
  },
  gray: {
    "50": "#F9FAFB",
    "100": "#F3F4F6",
    "200": "#E5E7EB",
    "300": "#D1D5DB",
    "400": "#9CA3AF",
    "500": "#6B7280",
    "600": "#4B5563",
    "700": "#374151",
    "800": "#1F2937",
    "900": "#111827",
    "950": "#030712",
  },
  zinc: {
    "50": "#FAFAFA",
    "100": "#F4F4F5",
    "200": "#E4E4E7",
    "300": "#D4D4D8",
    "400": "#A1A1AA",
    "500": "#71717A",
    "600": "#52525B",
    "700": "#3F3F46",
    "800": "#27272A",
    "900": "#18181B",
    "950": "#09090B",
  },
  neutral: {
    "50": "#FAFAFA",
    "100": "#F5F5F5",
    "200": "#E5E5E5",
    "300": "#D4D4D4",
    "400": "#A3A3A3",
    "500": "#737373",
    "600": "#525252",
    "700": "#404040",
    "800": "#262626",
    "900": "#171717",
    "950": "#0A0A0A",
  },
  stone: {
    "50": "#FAFAF9",
    "100": "#F5F5F4",
    "200": "#E7E5E4",
    "300": "#D6D3D1",
    "400": "#A8A29E",
    "500": "#78716C",
    "600": "#57534E",
    "700": "#44403C",
    "800": "#292524",
    "900": "#1C1917",
    "950": "#0C0A09",
  },
  red: {
    "50": "#FEF2F2",
    "100": "#FEE2E2",
    "200": "#FECACA",
    "300": "#FCA5A5",
    "400": "#F87171",
    "500": "#EF4444",
    "600": "#DC2626",
    "700": "#B91C1C",
    "800": "#991B1B",
    "900": "#7F1D1D",
    "950": "#450A0A",
  },
  orange: {
    "50": "#FFF7ED",
    "100": "#FFEDD5",
    "200": "#FED7AA",
    "300": "#FDBA74",
    "400": "#FB923C",
    "500": "#F97316",
    "600": "#EA580C",
    "700": "#C2410C",
    "800": "#9A3412",
    "900": "#7C2D12",
    "950": "#431407",
  },
  amber: {
    "50": "#FFFBEB",
    "100": "#FEF3C7",
    "200": "#FDE68A",
    "300": "#FCD34D",
    "400": "#FBBF24",
    "500": "#F59E0B",
    "600": "#D97706",
    "700": "#B45309",
    "800": "#92400E",
    "900": "#78350F",
    "950": "#451A03",
  },
  yellow: {
    "50": "#FEFCE8",
    "100": "#FEF9C3",
    "200": "#FEF08A",
    "300": "#FDE047",
    "400": "#FACC15",
    "500": "#EAB308",
    "600": "#CA8A04",
    "700": "#A16207",
    "800": "#854D0E",
    "900": "#713F12",
    "950": "#422006",
  },
  lime: {
    "50": "#F7FEE7",
    "100": "#ECFCCB",
    "200": "#D9F99D",
    "300": "#BEF264",
    "400": "#A3E635",
    "500": "#84CC16",
    "600": "#65A30D",
    "700": "#4D7C0F",
    "800": "#3F6212",
    "900": "#365314",
    "950": "#1A2E05",
  },
  green: {
    "50": "#F0FDF4",
    "100": "#DCFCE7",
    "200": "#BBF7D0",
    "300": "#86EFAC",
    "400": "#4ADE80",
    "500": "#22C55E",
    "600": "#16A34A",
    "700": "#15803D",
    "800": "#166534",
    "900": "#14532D",
    "950": "#052E16",
  },
  emerald: {
    "50": "#ECFDF5",
    "100": "#D1FAE5",
    "200": "#A7F3D0",
    "300": "#6EE7B7",
    "400": "#34D399",
    "500": "#10B981",
    "600": "#059669",
    "700": "#047857",
    "800": "#065F46",
    "900": "#064E3B",
    "950": "#022C22",
  },
  teal: {
    "50": "#F0FDFA",
    "100": "#CCFBF1",
    "200": "#99F6E4",
    "300": "#5EEAD4",
    "400": "#2DD4BF",
    "500": "#14B8A6",
    "600": "#0D9488",
    "700": "#0F766E",
    "800": "#115E59",
    "900": "#134E4A",
    "950": "#042F2E",
  },
  cyan: {
    "50": "#ECFEFF",
    "100": "#CFFAFE",
    "200": "#A5F3FC",
    "300": "#67E8F9",
    "400": "#22D3EE",
    "500": "#06B6D4",
    "600": "#0891B2",
    "700": "#0E7490",
    "800": "#155E75",
    "900": "#164E63",
    "950": "#083344",
  },
  sky: {
    "50": "#F0F9FF",
    "100": "#E0F2FE",
    "200": "#BAE6FD",
    "300": "#7DD3FC",
    "400": "#38BDF8",
    "500": "#0EA5E9",
    "600": "#0284C7",
    "700": "#0369A1",
    "800": "#075985",
    "900": "#0C4A6E",
    "950": "#082F49",
  },
  blue: {
    "50": "#EFF6FF",
    "100": "#DBEAFE",
    "200": "#BFDBFE",
    "300": "#93C5FD",
    "400": "#60A5FA",
    "500": "#3B82F6",
    "600": "#2563EB",
    "700": "#1D4ED8",
    "800": "#1E40AF",
    "900": "#1E3A8A",
    "950": "#172554",
  },
  indigo: {
    "50": "#EEF2FF",
    "100": "#E0E7FF",
    "200": "#C7D2FE",
    "300": "#A5B4FC",
    "400": "#818CF8",
    "500": "#6366F1",
    "600": "#4F46E5",
    "700": "#4338CA",
    "800": "#3730A3",
    "900": "#312E81",
    "950": "#1E1B4B",
  },
  violet: {
    "50": "#F5F3FF",
    "100": "#EDE9FE",
    "200": "#DDD6FE",
    "300": "#C4B5FD",
    "400": "#A78BFA",
    "500": "#8B5CF6",
    "600": "#7C3AED",
    "700": "#6D28D9",
    "800": "#5B21B6",
    "900": "#4C1D95",
    "950": "#2E1065",
  },
  purple: {
    "50": "#FAF5FF",
    "100": "#F3E8FF",
    "200": "#E9D5FF",
    "300": "#D8B4FE",
    "400": "#C084FC",
    "500": "#A855F7",
    "600": "#9333EA",
    "700": "#7E22CE",
    "800": "#6B21A8",
    "900": "#581C87",
    "950": "#3B0764",
  },
  fuchsia: {
    "50": "#FDF4FF",
    "100": "#FAE8FF",
    "200": "#F5D0FE",
    "300": "#F0ABFC",
    "400": "#E879F9",
    "500": "#D946EF",
    "600": "#C026D3",
    "700": "#A21CAF",
    "800": "#86198F",
    "900": "#701A75",
    "950": "#4A044E",
  },
  pink: {
    "50": "#FDF2F8",
    "100": "#FCE7F3",
    "200": "#FBCFE8",
    "300": "#F9A8D4",
    "400": "#F472B6",
    "500": "#EC4899",
    "600": "#DB2777",
    "700": "#BE185D",
    "800": "#9D174D",
    "900": "#831843",
    "950": "#500724",
  },
  rose: {
    "50": "#FFF1F2",
    "100": "#FFE4E6",
    "200": "#FECDD3",
    "300": "#FDA4AF",
    "400": "#FB7185",
    "500": "#F43F5E",
    "600": "#E11D48",
    "700": "#BE123C",
    "800": "#9F1239",
    "900": "#881337",
    "950": "#4C0519",
  },
};

export interface PrimitiveColor {
  /** DTCG reference string, e.g. "{color.clay.100}". */
  ref: string;
  /** Dotted path, e.g. "color.clay.100". */
  path: string;
  /** Group key, e.g. "neutral", "clay", or "amber". */
  group: string;
  /** Step key when inside a scale, e.g. "100". */
  step?: string;
  /** Display label without "color.", e.g. "clay.100" or "white". */
  label: string;
  /** 6-digit uppercase hex value. */
  hex: string;
  /** True when defined in tokens/primitive/color.json (D47). */
  approved: boolean;
}

export interface PrimitiveGroup {
  id: string;
  label: string;
  description?: string;
  colors: PrimitiveColor[];
}

export interface SemanticColorEntry {
  /** Token name without "color.", e.g. "accent". */
  name: string;
  /** Emitted CSS variable name without "--", e.g. "mk-color-accent". */
  cssName: string;
  /** Dotted path, e.g. "color.accent". */
  path: string;
  type: string;
  description: string;
  /** Original DTCG $value reference or hex. */
  ref: string;
  /** Resolved opaque 6-digit hex before alpha. */
  hex: string;
  /** Optional alpha from $extensions["in.manjunathhk"].alpha. */
  alpha?: number;
  /** Final CSS value (hex or rgba(...)). */
  resolvedValue: string;
}

export type RawPrimitiveTree = {
  color: Record<string, unknown>;
};

export type RawSemanticToken = {
  $type: string;
  $description?: string;
  $value: string;
  $extensions?: Record<string, Record<string, unknown>>;
};

export interface ColorSources {
  rawPrimitive: RawPrimitiveTree;
  rawPrimitiveText: string;
  primitives: PrimitiveColor[];
  primitiveGroups: PrimitiveGroup[];
  tailwindGroups: PrimitiveGroup[];
  modes: Record<Mode, SemanticColorEntry[]>;
}

export interface ColorEditValue {
  /** Either a primitive/Tailwind ref "{color.clay.100}" or a custom 6-digit hex "#123456". */
  value: string;
  alpha?: number;
}

export type ColorEdits = Record<Mode, Record<string, ColorEditValue>>;

export const TIGHT_HEADROOM_KEYS: Record<Mode, readonly string[]> = {
  light: [
    "border-control|bg-subtle|",
    "danger|bg-subtle|",
    "text-muted|caption-bar|#000000",
    "info|bg-subtle|",
    "on-highlight|highlight|",
    "warning|bg-subtle|",
  ],
  dark: [
    "text-muted|selected-row|surface",
    "text-muted|caption-bar|#ffffff",
    "text-muted|surface|",
    "danger|surface|",
    "border-control|surface|",
  ],
};

export function resolveColorValue(hex: string, alpha?: number): string {
  const match = HEX_RE.exec(hex);
  if (!match) {
    throw new Error(`Invalid hex colour "${hex}"; expected 6-digit #rrggbb.`);
  }
  if (alpha === undefined) return hex.toUpperCase();
  const [r = 0, g = 0, b = 0] = match.slice(1).map((part) => Number.parseInt(part, 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePrimitives(raw: RawPrimitiveTree): {
  primitives: PrimitiveColor[];
  primitiveGroups: PrimitiveGroup[];
} {
  const primitives: PrimitiveColor[] = [];
  const primitiveGroups: PrimitiveGroup[] = [];
  const neutral: PrimitiveColor[] = [];

  for (const [key, entry] of Object.entries(raw.color)) {
    if (key.startsWith("$")) continue;
    if (!isRecord(entry)) {
      throw new Error(`Primitive color.${key} in ${PRIMITIVE_FILE} must be an object.`);
    }
    if (typeof entry.$value === "string") {
      if (!HEX_RE.test(entry.$value)) {
        throw new Error(
          `Primitive color.${key} in ${PRIMITIVE_FILE} has invalid hex "${entry.$value}".`,
        );
      }
      const item: PrimitiveColor = {
        ref: `{color.${key}}`,
        path: `color.${key}`,
        group: "neutral",
        label: key,
        hex: entry.$value.toUpperCase(),
        approved: true,
      };
      neutral.push(item);
      primitives.push(item);
      continue;
    }

    const groupColors: PrimitiveColor[] = [];
    for (const [step, stepEntry] of Object.entries(entry)) {
      if (step.startsWith("$")) continue;
      if (!isRecord(stepEntry) || typeof stepEntry.$value !== "string") {
        throw new Error(`Primitive color.${key}.${step} in ${PRIMITIVE_FILE} lacks string $value.`);
      }
      if (!HEX_RE.test(stepEntry.$value)) {
        throw new Error(
          `Primitive color.${key}.${step} in ${PRIMITIVE_FILE} has invalid hex "${stepEntry.$value}".`,
        );
      }
      const item: PrimitiveColor = {
        ref: `{color.${key}.${step}}`,
        path: `color.${key}.${step}`,
        group: key,
        step,
        label: `${key}.${step}`,
        hex: stepEntry.$value.toUpperCase(),
        approved: true,
      };
      groupColors.push(item);
      primitives.push(item);
    }
    const group: PrimitiveGroup = {
      id: key,
      label: key[0] ? `${key[0].toUpperCase()}${key.slice(1)}` : key,
      colors: groupColors,
    };
    if (typeof entry.$description === "string") group.description = entry.$description;
    primitiveGroups.push(group);
  }

  if (neutral.length > 0) {
    primitiveGroups.unshift({
      id: "neutral",
      label: "Neutral",
      description: "Pure white and black primitives.",
      colors: neutral,
    });
  }

  return { primitives, primitiveGroups };
}

function buildTailwindGroups(approvedByRef: Map<string, PrimitiveColor>): PrimitiveGroup[] {
  return Object.entries(TAILWIND_SCALE_HEX).map(([scale, steps]) => ({
    id: `tw-${scale}`,
    label: scale[0] ? `${scale[0].toUpperCase()}${scale.slice(1)}` : scale,
    colors: Object.entries(steps).map(([step, hex]) => {
      const ref = `{color.${scale}.${step}}`;
      return {
        ref,
        path: `color.${scale}.${step}`,
        group: scale,
        step,
        label: `${scale}.${step}`,
        hex: hex.toUpperCase(),
        approved: approvedByRef.has(ref),
      };
    }),
  }));
}

function parseSemanticMode(
  mode: Mode,
  byRef: Map<string, PrimitiveColor>,
  set: TokenSet,
): SemanticColorEntry[] {
  const file = semanticFile(mode);
  const parsed = JSON.parse(readFileSync(file, "utf8")) as { color?: unknown };
  if (!isRecord(parsed.color)) {
    throw new Error(`${file} must contain a top-level "color" object.`);
  }
  const builtByPath = new Map(set.modes[mode].map((token) => [token.path, token]));
  const entries: SemanticColorEntry[] = [];

  for (const [name, rawEntry] of Object.entries(parsed.color)) {
    if (name.startsWith("$")) continue;
    if (!isRecord(rawEntry) || typeof rawEntry.$value !== "string") {
      throw new Error(`color.${name} (${mode}) in ${file} must define a string $value.`);
    }
    const refMatch = REF_RE.exec(rawEntry.$value);
    let hex: string;
    if (refMatch) {
      const primitive = byRef.get(rawEntry.$value);
      if (!primitive) {
        throw new Error(
          `color.${name} (${mode}) in ${file} references unknown primitive "${rawEntry.$value}".`,
        );
      }
      hex = primitive.hex;
    } else if (HEX_RE.test(rawEntry.$value)) {
      hex = rawEntry.$value.toUpperCase();
    } else {
      throw new Error(
        `color.${name} (${mode}) in ${file} has unsupported $value "${rawEntry.$value}".`,
      );
    }

    const ext = isRecord(rawEntry.$extensions) ? rawEntry.$extensions[EXTENSION] : undefined;
    const alpha = isRecord(ext) && typeof ext.alpha === "number" ? ext.alpha : undefined;
    const resolvedValue = resolveColorValue(hex, alpha);
    const built = builtByPath.get(`color.${name}`);
    if (!built) {
      throw new Error(`color.${name} (${mode}) in ${file} is missing from built TokenSet.`);
    }
    if (String(built.value).toLowerCase() !== resolvedValue.toLowerCase()) {
      throw new Error(
        `color.${name} (${mode}) resolved "${resolvedValue}" from ${file}, expected "${built.value}" from TokenSet.`,
      );
    }

    const entry: SemanticColorEntry = {
      name,
      cssName: built.name,
      path: `color.${name}`,
      type: typeof rawEntry.$type === "string" ? rawEntry.$type : "color",
      description: typeof rawEntry.$description === "string" ? rawEntry.$description : "",
      ref: rawEntry.$value,
      hex,
      resolvedValue,
    };
    if (alpha !== undefined) entry.alpha = alpha;
    entries.push(entry);
  }

  for (const built of set.modes[mode]) {
    if (!entries.some((entry) => entry.path === built.path)) {
      throw new Error(`${built.path} (${mode}) is in TokenSet but missing from ${file}.`);
    }
  }

  return entries;
}

/** Loads primitive, dev-only Tailwind scale, and semantic colour sources for the playground. */
export function loadColorSources(set: TokenSet): ColorSources {
  const rawPrimitiveText = readFileSync(PRIMITIVE_FILE, "utf8").replaceAll("\r\n", "\n");
  const rawPrimitive = JSON.parse(rawPrimitiveText) as RawPrimitiveTree;
  if (!isRecord(rawPrimitive.color)) {
    throw new Error(`${PRIMITIVE_FILE} must contain a top-level "color" object.`);
  }
  const { primitives, primitiveGroups } = parsePrimitives(rawPrimitive);
  const byRef = new Map(primitives.map((item) => [item.ref, item]));

  return {
    rawPrimitive,
    rawPrimitiveText,
    primitives,
    primitiveGroups,
    tailwindGroups: buildTailwindGroups(byRef),
    modes: {
      light: parseSemanticMode("light", byRef, set),
      dark: parseSemanticMode("dark", byRef, set),
    },
  };
}

/** Builds DTCG export JSON strings for primitive and light/dark semantic colour files. */
export function exportColorFiles(
  sources: ColorSources,
  edits?: Partial<ColorEdits>,
  diffOnly = false,
): {
  primitiveJson: string;
  lightJson: string;
  darkJson: string;
  hasCustomHex: boolean;
} {
  const customEntries: Record<string, { $value: string }> = {};
  const addedTailwind: Record<string, Record<string, { $value: string }>> = {};
  const approvedByRef = new Map(sources.primitives.map((item) => [item.ref, item]));
  const tailwindByRef = new Map(
    sources.tailwindGroups.flatMap((group) => group.colors.map((color) => [color.ref, color])),
  );

  const buildModeJson = (mode: Mode): string => {
    const outColor: Record<string, RawSemanticToken> = {};
    for (const baseEntry of sources.modes[mode]) {
      const edit = edits?.[mode]?.[baseEntry.name];
      const targetValue = edit?.value ?? baseEntry.ref;
      const targetAlpha = edit?.alpha !== undefined ? edit.alpha : baseEntry.alpha;
      const changed = targetValue !== baseEntry.ref || targetAlpha !== baseEntry.alpha;
      if (diffOnly && !changed) continue;

      let semanticValue = targetValue;
      if (!approvedByRef.has(targetValue)) {
        const tw = tailwindByRef.get(targetValue);
        if (tw && tw.step) {
          const groupMap = addedTailwind[tw.group] ?? {};
          groupMap[tw.step] = { $value: tw.hex };
          addedTailwind[tw.group] = groupMap;
          semanticValue = tw.ref;
        } else if (HEX_RE.test(targetValue)) {
          const customKey = `${mode}-${baseEntry.name}`;
          customEntries[customKey] = { $value: targetValue.toUpperCase() };
          semanticValue = `{color.custom.${customKey}}`;
        } else {
          throw new Error(
            `color.${baseEntry.name} (${mode}) export value "${targetValue}" is neither a known primitive nor a 6-digit hex.`,
          );
        }
      }

      const tokenObj: RawSemanticToken = {
        $type: baseEntry.type,
        ...(baseEntry.description ? { $description: baseEntry.description } : {}),
        $value: semanticValue,
      };
      if (targetAlpha !== undefined) {
        tokenObj.$extensions = {
          [EXTENSION]: { alpha: targetAlpha },
        };
      }
      outColor[baseEntry.name] = tokenObj;
    }
    return `${JSON.stringify({ color: outColor }, null, 2)}\n`;
  };

  const lightJson = buildModeJson("light");
  const darkJson = buildModeJson("dark");
  const hasAddedTailwind = Object.keys(addedTailwind).length > 0;
  const hasCustomEntries = Object.keys(customEntries).length > 0;
  const hasUnapproved = hasAddedTailwind || hasCustomEntries;

  let primitiveJson: string;
  if (diffOnly) {
    if (!hasUnapproved) {
      primitiveJson = "{}\n";
    } else {
      const diffColor: Record<string, unknown> = { $type: "color" };
      for (const [scale, steps] of Object.entries(addedTailwind)) {
        diffColor[scale] = {
          $description: `Added from Tailwind ${scale} (requires D47 approval).`,
          ...steps,
        };
      }
      if (hasCustomEntries) {
        diffColor.custom = {
          $description: "Unapproved custom hex values from playground (requires D47 approval).",
          ...customEntries,
        };
      }
      primitiveJson = `${JSON.stringify({ color: diffColor }, null, 2)}\n`;
    }
  } else if (hasUnapproved) {
    const mergedColor: Record<string, unknown> = { ...sources.rawPrimitive.color };
    for (const [scale, steps] of Object.entries(addedTailwind)) {
      const existing = isRecord(mergedColor[scale])
        ? (mergedColor[scale] as Record<string, unknown>)
        : { $description: `Added from Tailwind ${scale} (requires D47 approval).` };
      mergedColor[scale] = { ...existing, ...steps };
    }
    if (hasCustomEntries) {
      mergedColor.custom = {
        $description: "Unapproved custom hex values from playground (requires D47 approval).",
        ...customEntries,
      };
    }
    primitiveJson = `${JSON.stringify({ color: mergedColor }, null, 2)}\n`;
  } else {
    primitiveJson = sources.rawPrimitiveText;
  }

  return {
    primitiveJson,
    lightJson,
    darkJson,
    hasCustomHex: hasUnapproved,
  };
}
