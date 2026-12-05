/**
 * Fails if an emitted token name or a site-controls name (D54) was removed or
 * renamed since the latest published version, unless package.json has a
 * higher MAJOR version.
 *
 * For compatibility checks, the baseline is the npm `latest` dist tag. That
 * intentionally excludes `next` pre-releases (D20); same-version unchanged
 * builds are allowed to compare equal and be treated as a no-op.
 */
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import ts from "typescript";

const PACKAGE = "@manjunathhk/design-tokens";
const REGISTRY = "https://registry.npmjs.org";
const CSS_PATH = "dist/tokens.css";
const JSON_PATH = "dist/tokens.json";
const STYLELINT_PATH = "dist/stylelint.mjs";
/** Files whose site-controls surface (D54) is versioned API. */
export const SITE_CONTROLS_PATHS = ["dist/base.css", "dist/controls.js"] as const;
const JSON_GROUPS = ["light", "dark", "shared", "breakpoints"] as const;
const KNOWN_COLOR_FUNCTIONS = [
  "rgb",
  "rgba",
  "hsl",
  "hsla",
  "hwb",
  "lab",
  "lch",
  "oklab",
  "oklch",
  "color",
  "color-mix",
] as const;

/** Custom property names declared in a stylesheet, sorted. */
export function tokenNames(css: string): string[] {
  return [...new Set([...css.matchAll(/(--[^\s:;]+)\s*:/g)].map((m) => m[1] ?? ""))].sort();
}

export function cssValueMap(css: string): Record<string, string> {
  return Object.fromEntries(
    [...css.matchAll(/(--[^\s:;]+)\s*:\s*([^;]+);/g)].map((match) => [
      match[1] ?? "",
      (match[2] ?? "").trim(),
    ]),
  );
}

export function jsonValueMap(json: TokensJson): Record<string, string | number> {
  return Object.fromEntries(
    JSON_GROUPS.flatMap((group) =>
      Object.entries(json[group]).map(([key, value]) => [
        `${group}.${key}`,
        value as string | number,
      ]),
    ),
  );
}

export interface TokensJson {
  version: string;
  light: Record<string, unknown>;
  dark: Record<string, unknown>;
  shared: Record<string, unknown>;
  breakpoints: Record<string, unknown>;
}

/** "group.key" names for every key in every group of a tokens.json object, sorted. */
export function jsonNames(json: TokensJson): string[] {
  return JSON_GROUPS.flatMap((group) =>
    Object.keys(json[group]).map((key) => `${group}.${key}`),
  ).sort();
}

export function parseVersion(version: string): { major: number; minor: number; patch: number } {
  const normalized = version.trim().replace(/^v/, "").split("-")[0] ?? "";
  const withoutBuild = normalized.split("+")[0] ?? "";
  const parts = withoutBuild.split(".");
  if (parts.length !== 3) {
    throw new Error(
      `Invalid version format: ${version}. Expected X.Y.Z, with optional prerelease.`,
    );
  }

  const [majorText, minorText, patchText] = parts;
  if (majorText === undefined || minorText === undefined || patchText === undefined) {
    throw new Error(
      `Invalid version format: ${version}. Expected X.Y.Z, with optional prerelease.`,
    );
  }

  const major = Number.parseInt(majorText, 10);
  const minor = Number.parseInt(minorText, 10);
  const patch = Number.parseInt(patchText, 10);

  if ([major, minor, patch].some((value) => Number.isNaN(value))) {
    throw new Error(
      `Invalid version format: ${version}. Expected X.Y.Z, with optional prerelease.`,
    );
  }

  return { major, minor, patch };
}

function bumpLevel(version: string) {
  const parsed = parseVersion(version);
  return { major: parsed.major, minor: parsed.minor, patch: parsed.patch };
}

function versionAtLeast(
  localVersion: string,
  publishedVersion: string,
  minimum: "minor" | "major",
) {
  const local = bumpLevel(localVersion);
  const published = bumpLevel(publishedVersion);
  if (local.major > published.major) return true;
  if (local.major < published.major) return false;
  if (minimum === "major") return false;
  return local.minor > published.minor;
}

export interface Diff {
  removed: string[];
  added: string[];
  ok: boolean;
}

export function diffNames(
  published: { version: string; names: string[] },
  local: { version: string; names: string[] },
): Diff {
  const localSet = new Set(local.names);
  const publishedSet = new Set(published.names);
  const removed = published.names.filter((n) => !localSet.has(n));
  const added = local.names.filter((n) => !publishedSet.has(n));
  const ok =
    removed.length === 0
      ? added.length === 0 || versionAtLeast(local.version, published.version, "minor")
      : versionAtLeast(local.version, published.version, "major");
  return { removed, added, ok };
}

export interface ValueDiff {
  changed: string[];
  ok: boolean;
}

export function diffValues(
  published: { version: string; values: Record<string, string | number> },
  local: { version: string; values: Record<string, string | number> },
): ValueDiff {
  const names = [
    ...new Set([...Object.keys(published.values), ...Object.keys(local.values)]),
  ].sort();
  const changed = names.filter((name) => {
    if (!(name in published.values) || !(name in local.values)) return false;
    return published.values[name] !== local.values[name];
  });
  return {
    changed,
    ok: changed.length === 0 || versionAtLeast(local.version, published.version, "minor"),
  };
}

export interface StylelintRuleChange {
  rule: string;
  change: "stricter" | "looser";
  required: "MAJOR" | "MINOR";
}

export interface StylelintDiff {
  changes: StylelintRuleChange[];
  ok: boolean;
}

function propertyKey(name: ts.PropertyName, sourceFile: ts.SourceFile): string {
  if (
    ts.isIdentifier(name) ||
    ts.isStringLiteral(name) ||
    ts.isNoSubstitutionTemplateLiteral(name) ||
    ts.isNumericLiteral(name)
  ) {
    return name.text;
  }
  throw new Error(
    `Expected static property name in dist/stylelint.mjs, got ${name.getText(sourceFile)}.`,
  );
}

function evalStaticLiteral(node: ts.Expression, sourceFile: ts.SourceFile): unknown {
  if (ts.isParenthesizedExpression(node)) {
    return evalStaticLiteral(node.expression, sourceFile);
  }
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (ts.isNumericLiteral(node)) {
    return Number(node.text);
  }
  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(node.operand)
  ) {
    return -Number(node.operand.text);
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isRegularExpressionLiteral(node)) return node.text;
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map((el) => {
      if (ts.isOmittedExpression(el) || ts.isSpreadElement(el)) {
        throw new Error(
          `Unsupported array element in dist/stylelint.mjs: ${el.getText(sourceFile)}.`,
        );
      }
      return evalStaticLiteral(el, sourceFile);
    });
  }
  if (ts.isObjectLiteralExpression(node)) {
    const obj: Record<string, unknown> = {};
    for (const prop of node.properties) {
      if (!ts.isPropertyAssignment(prop)) {
        throw new Error(`Unsupported property in dist/stylelint.mjs: ${prop.getText(sourceFile)}.`);
      }
      const key = propertyKey(prop.name, sourceFile);
      if (key === "__proto__") {
        throw new Error("Unsupported __proto__ property in dist/stylelint.mjs.");
      }
      obj[key] = evalStaticLiteral(prop.initializer, sourceFile);
    }
    return obj;
  }
  throw new Error(
    `Unsupported non-literal expression in dist/stylelint.mjs: ${node.getText(sourceFile)}.`,
  );
}

/** Parses dist/stylelint.mjs without executing it, accepting only static literal values. */
export function parseStylelintConfig(raw: string): Record<string, unknown> {
  const transpiled = ts.transpileModule(raw, {
    compilerOptions: {
      allowJs: true,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
    },
    reportDiagnostics: true,
  });
  if (transpiled.diagnostics?.length) {
    const detail = transpiled.diagnostics
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, " "))
      .join("; ");
    throw new Error(`Expected dist/stylelint.mjs to be valid JavaScript: ${detail}`);
  }

  const sourceFile = ts.createSourceFile(
    "stylelint.mjs",
    raw,
    ts.ScriptTarget.ESNext,
    true,
    ts.ScriptKind.JS,
  );
  if (sourceFile.statements.length !== 1) {
    throw new Error("Expected dist/stylelint.mjs to export a default config object.");
  }
  const stmt = sourceFile.statements[0];
  if (!stmt || !ts.isExportAssignment(stmt) || stmt.isExportEquals) {
    throw new Error("Expected dist/stylelint.mjs to export a default config object.");
  }

  let expr = stmt.expression;
  while (ts.isParenthesizedExpression(expr)) {
    expr = expr.expression;
  }
  if (!ts.isObjectLiteralExpression(expr)) {
    throw new Error("Expected dist/stylelint.mjs to export a default config object.");
  }

  const config = evalStaticLiteral(expr, sourceFile) as Record<string, unknown>;
  if (
    "rules" in config &&
    config.rules !== undefined &&
    (typeof config.rules !== "object" || config.rules === null || Array.isArray(config.rules))
  ) {
    throw new Error("Expected dist/stylelint.mjs rules to be an object.");
  }
  return config;
}

function colorFunctionSet(value: unknown): Set<string> {
  const patterns = Array.isArray(value) ? value : [value];
  const matches = new Set<string>();

  for (const entry of patterns) {
    const text = typeof entry === "string" ? entry : String(entry ?? "");
    if (text === "") continue;
    const regexMatch = text.match(/^\/(.*)\/([a-z]*)$/i);
    if (!regexMatch) {
      const normalized = text.trim().toLowerCase();
      if (normalized) matches.add(normalized);
      continue;
    }
    const [, pattern, flags] = regexMatch;
    if (pattern === undefined || flags === undefined) continue;
    const regex = new RegExp(pattern, flags);
    for (const name of KNOWN_COLOR_FUNCTIONS) {
      if (regex.test(name)) matches.add(name);
    }
  }
  return matches;
}

function ruleStrictness(rule: string, value: unknown): number | undefined {
  if (rule === "color-no-hex") return value === true ? 1 : 0;
  if (rule === "color-named") {
    switch (value) {
      case "never":
        return 4;
      case "never-where-possible":
        return 3;
      case "always-where-possible":
        return 2;
      case "always":
        return 1;
      default:
        return undefined;
    }
  }
  if (rule === "function-disallowed-list") {
    return colorFunctionSet(value).size;
  }
  return undefined;
}

export function diffStylelintConfig(
  published: { version: string; config: string },
  local: { version: string; config: string },
): StylelintDiff {
  const publishedConfig = parseStylelintConfig(published.config) as {
    rules?: Record<string, unknown>;
  };
  const localConfig = parseStylelintConfig(local.config) as { rules?: Record<string, unknown> };
  const publishedRules = publishedConfig.rules ?? {};
  const localRules = localConfig.rules ?? {};
  const rules = new Set([...Object.keys(publishedRules), ...Object.keys(localRules)]);
  const changes: StylelintRuleChange[] = [];

  for (const rule of [...rules].sort()) {
    const prev = publishedRules[rule];
    const current = localRules[rule];
    if (prev === current) continue;

    const previousStrictness = ruleStrictness(rule, prev);
    const currentStrictness = ruleStrictness(rule, current);
    if (previousStrictness === undefined || currentStrictness === undefined) {
      continue;
    }

    if (currentStrictness > previousStrictness) {
      changes.push({ rule, change: "stricter", required: "MAJOR" });
    } else if (currentStrictness < previousStrictness) {
      changes.push({ rule, change: "looser", required: "MINOR" });
    }
  }

  const ok =
    changes.length === 0 ||
    changes.every((change) =>
      change.required === "MAJOR"
        ? versionAtLeast(local.version, published.version, "major")
        : versionAtLeast(local.version, published.version, "minor"),
    );

  return { changes, ok };
}

/**
 * The site-controls API (D54) a stylesheet or script relies on, sorted:
 * `data-mk-*` attribute names; attribute values written as an attribute
 * selector (`[data-mk-width="full"]`) or as
 * `setAttribute("data-mk-width", "full")`; localStorage keys, which are the
 * string literals starting with `mk-`; and event names passed to `new Event()`
 * or `new CustomEvent()`. Comments are ignored.
 */
export function siteControlsSurface(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const items = new Set<string>();
  for (const m of code.matchAll(/data-mk-[a-z0-9]+(?:-[a-z0-9]+)*/g)) {
    items.add(`attribute ${m[0]}`);
  }
  for (const m of code.matchAll(
    /\[\s*(data-mk-[a-z0-9-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]"']+))/g,
  )) {
    items.add(`attribute ${m[1]}="${m[2] ?? m[3] ?? m[4]}"`);
  }
  for (const m of code.matchAll(
    /setAttribute\(\s*(["'])(data-mk-[a-z0-9-]+)\1\s*,\s*(["'])(.*?)\3\s*\)/g,
  )) {
    items.add(`attribute ${m[2]}="${m[4]}"`);
  }
  for (const m of code.matchAll(/(["'`])(mk-[a-z0-9-]+)\1/g)) {
    items.add(`storage key ${m[2]}`);
  }
  for (const m of code.matchAll(/new\s+(?:Custom)?Event\(\s*(["'`])(.*?)\1/g)) {
    items.add(`event ${m[2]}`);
  }
  return [...items].sort();
}

export interface FileDiff extends Diff {
  path: string;
}

/**
 * Compares the site-controls surface of each file in SITE_CONTROLS_PATHS. A
 * file missing on one side has an empty surface, so a file missing from the
 * published version counts only as additions.
 */
export function diffSiteControls(
  published: { version: string; files: Record<string, string | undefined> },
  local: { version: string; files: Record<string, string | undefined> },
): FileDiff[] {
  const surface = (source: string | undefined) =>
    source === undefined ? [] : siteControlsSurface(source);
  return SITE_CONTROLS_PATHS.map((path) => ({
    path,
    ...diffNames(
      { version: published.version, names: surface(published.files[path]) },
      { version: local.version, names: surface(local.files[path]) },
    ),
  }));
}

/**
 * The failure message for a name diff, or undefined if it passes. A removal
 * also lists the additions, so a rename shows both names.
 */
export function namesError(subject: string, diff: Diff): string | undefined {
  if (diff.ok) return undefined;
  const added = diff.added.length > 0 ? `; added ${diff.added.join(", ")}` : "";
  if (diff.removed.length > 0) {
    return (
      `${subject}: removed ${diff.removed.join(", ")}${added}. ` +
      `A removal or rename requires a MAJOR bump or restoration.`
    );
  }
  return `${subject}: added ${diff.added.join(", ")}. An addition requires a MINOR bump.`;
}

/** The failure message for one file's site-controls diff, or undefined if it passes. */
export function siteControlsError(diff: FileDiff): string | undefined {
  return namesError(`Site controls in ${diff.path}`, diff);
}

/** Reads one file from an npm tarball (gzipped ustar). */
export function readFromTarball(tgz: Buffer, path: string): string | undefined {
  const tar = gunzipSync(tgz);
  const field = (block: Buffer, start: number, length: number) =>
    block
      .subarray(start, start + length)
      .toString("utf8")
      .replace(/\0.*$/s, "");
  for (let offset = 0; offset + 512 <= tar.length;) {
    const header = tar.subarray(offset, offset + 512);
    const name = field(header, 0, 100);
    if (!name) break;
    const prefix = field(header, 345, 155);
    const size = parseInt(field(header, 124, 12).trim() || "0", 8);
    const fullName = prefix ? `${prefix}/${name}` : name;
    offset += 512;
    if (fullName.replace(/^[^/]+\//, "") === path) {
      return tar.subarray(offset, offset + size).toString("utf8");
    }
    offset += Math.ceil(size / 512) * 512;
  }
  return undefined;
}

async function main(): Promise<void> {
  const local = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
  const localCss = readFileSync(CSS_PATH, "utf8");
  const localNames = tokenNames(localCss);
  const localCssValues = cssValueMap(localCss);
  const localJsonRaw = readFileSync(JSON_PATH, "utf8");
  const localJson = JSON.parse(localJsonRaw) as TokensJson;
  const localJsonNames = jsonNames(localJson);
  const localJsonValues = jsonValueMap(localJson);
  const localStylelint = readFileSync(STYLELINT_PATH, "utf8");
  const localSiteControls = Object.fromEntries(
    SITE_CONTROLS_PATHS.map((path) => [
      path,
      existsSync(path) ? readFileSync(path, "utf8") : undefined,
    ]),
  );

  const res = await fetch(`${REGISTRY}/${PACKAGE.replace("/", "%2F")}`);
  if (res.status === 404) {
    console.log(`Notice: ${PACKAGE} is not on npm yet; nothing to compare against. Passing.`);
    return;
  }
  if (!res.ok) throw new Error(`npm registry returned ${res.status} for ${PACKAGE}.`);
  const meta = (await res.json()) as {
    "dist-tags"?: { latest?: string };
    versions: Record<string, { dist: { tarball: string } }>;
  };
  const latest = meta["dist-tags"]?.latest;
  if (!latest) {
    console.log(`Notice: ${PACKAGE} has no "latest" version on npm yet. Passing.`);
    return;
  }
  const tarballUrl = meta.versions[latest]?.dist.tarball;
  if (!tarballUrl) throw new Error(`npm metadata for ${PACKAGE}@${latest} has no tarball URL.`);
  const tgz = await fetch(tarballUrl);
  if (!tgz.ok) throw new Error(`Downloading ${tarballUrl} failed with ${tgz.status}.`);
  const tarball = Buffer.from(await tgz.arrayBuffer());
  const css = readFromTarball(tarball, CSS_PATH);
  if (css === undefined) throw new Error(`${PACKAGE}@${latest} has no ${CSS_PATH}.`);

  const publishedCssValues = cssValueMap(css);
  const cssDiff = diffNames(
    { version: latest, names: tokenNames(css) },
    { version: local.version, names: localNames },
  );
  const cssValueDiff = diffValues(
    { version: latest, values: publishedCssValues },
    { version: local.version, values: localCssValues },
  );
  console.log(
    `API diff (CSS) against ${PACKAGE}@${latest} (local ${local.version}): ` +
      `${cssDiff.added.length} added, ${cssDiff.removed.length} removed, ${cssValueDiff.changed.length} value changes.`,
  );
  for (const n of cssDiff.added) console.log(`  + ${n}`);
  for (const n of cssDiff.removed) console.log(`  - ${n}`);
  for (const n of cssValueDiff.changed) console.log(`  ~ ${n}`);

  const publishedJsonRaw = readFromTarball(tarball, JSON_PATH);
  let jsonDiff: Diff = { removed: [], added: [], ok: true };
  let jsonValueDiff: ValueDiff = { changed: [], ok: true };
  if (publishedJsonRaw === undefined) {
    console.log(
      `Notice: ${PACKAGE}@${latest} has no ${JSON_PATH} (published before it shipped); ` +
        `comparing CSS only.`,
    );
  } else {
    const publishedJson = JSON.parse(publishedJsonRaw) as TokensJson;
    jsonDiff = diffNames(
      { version: latest, names: jsonNames(publishedJson) },
      { version: local.version, names: localJsonNames },
    );
    jsonValueDiff = diffValues(
      { version: latest, values: jsonValueMap(publishedJson) },
      { version: local.version, values: localJsonValues },
    );
    console.log(
      `API diff (tokens.json) against ${PACKAGE}@${latest} (local ${local.version}): ` +
        `${jsonDiff.added.length} added, ${jsonDiff.removed.length} removed, ${jsonValueDiff.changed.length} value changes.`,
    );
    for (const n of jsonDiff.added) console.log(`  + ${n}`);
    for (const n of jsonDiff.removed) console.log(`  - ${n}`);
    for (const n of jsonValueDiff.changed) console.log(`  ~ ${n}`);
  }

  const publishedStylelintRaw = readFromTarball(tarball, STYLELINT_PATH);
  let stylelintDiff: StylelintDiff = { changes: [], ok: true };
  if (publishedStylelintRaw === undefined) {
    console.log(
      `Notice: ${PACKAGE}@${latest} has no ${STYLELINT_PATH} (published before stylelint export shipped); ` +
        `comparing only tokens.`,
    );
  } else {
    stylelintDiff = diffStylelintConfig(
      { version: latest, config: publishedStylelintRaw },
      { version: local.version, config: localStylelint },
    );
    console.log(
      `Stylelint diff against ${PACKAGE}@${latest} (local ${local.version}): ` +
        `${stylelintDiff.changes.length} rule changes.`,
    );
    for (const change of stylelintDiff.changes) {
      console.log(`  ${change.change} ${change.rule} (${change.required})`);
    }
  }

  const publishedSiteControls = Object.fromEntries(
    SITE_CONTROLS_PATHS.map((path) => [path, readFromTarball(tarball, path)]),
  );
  const siteControlsDiffs = diffSiteControls(
    { version: latest, files: publishedSiteControls },
    { version: local.version, files: localSiteControls },
  );
  for (const diff of siteControlsDiffs) {
    if (publishedSiteControls[diff.path] === undefined) {
      console.log(
        `Notice: ${PACKAGE}@${latest} has no ${diff.path}; its site controls count only as additions.`,
      );
    }
    console.log(
      `API diff (site controls in ${diff.path}) against ${PACKAGE}@${latest} (local ${local.version}): ` +
        `${diff.added.length} added, ${diff.removed.length} removed.`,
    );
    for (const n of diff.added) console.log(`  + ${n}`);
    for (const n of diff.removed) console.log(`  - ${n}`);
  }

  const errors: string[] = [];
  const cssError = namesError("CSS custom properties", cssDiff);
  if (cssError) errors.push(cssError);
  if (!cssValueDiff.ok) {
    errors.push(
      `CSS values: ${cssValueDiff.changed.join(", ") || "no changed values"}. ` +
        `This requires a MINOR bump or restoration.`,
    );
  }
  const jsonError = namesError("tokens.json keys", jsonDiff);
  if (jsonError) errors.push(jsonError);
  if (!jsonValueDiff.ok) {
    errors.push(
      `tokens.json values: ${jsonValueDiff.changed.join(", ") || "no changed values"}. ` +
        `This requires a MINOR bump or restoration.`,
    );
  }
  if (!stylelintDiff.ok) {
    const detail = stylelintDiff.changes
      .map((change) => `${change.rule} (${change.change}; ${change.required})`)
      .join(", ");
    errors.push(`Stylelint config: ${detail}. This requires the documented bump. `);
  }
  for (const diff of siteControlsDiffs) {
    const error = siteControlsError(diff);
    if (error) errors.push(error);
  }
  if (errors.length > 0) {
    throw new Error(`Compatibility check failed: ${errors.join(" ")}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
