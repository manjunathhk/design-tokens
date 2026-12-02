import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(file, "utf8");
const roleFontFiles = [
  "familjen-grotesk-latin-400-italic.woff2",
  "familjen-grotesk-latin-400-normal.woff2",
  "familjen-grotesk-latin-500-normal.woff2",
  "familjen-grotesk-latin-600-normal.woff2",
  "familjen-grotesk-latin-700-normal.woff2",
  "figtree-latin-400-italic.woff2",
  "figtree-latin-400-normal.woff2",
  "figtree-latin-500-normal.woff2",
  "figtree-latin-600-normal.woff2",
  "figtree-latin-700-normal.woff2",
  "spline-sans-mono-latin-400-italic.woff2",
  "spline-sans-mono-latin-400-normal.woff2",
  "spline-sans-mono-latin-500-normal.woff2",
  "spline-sans-mono-latin-700-normal.woff2",
] as const;
// D56: kept until the next MAJOR for sites that name Inter or JetBrains Mono themselves.
const legacyFontFiles = [
  "inter-latin-400-italic.woff2",
  "inter-latin-400-normal.woff2",
  "inter-latin-500-normal.woff2",
  "inter-latin-600-normal.woff2",
  "inter-latin-700-normal.woff2",
  "jetbrains-mono-latin-400-italic.woff2",
  "jetbrains-mono-latin-400-normal.woff2",
  "jetbrains-mono-latin-500-normal.woff2",
  "jetbrains-mono-latin-700-normal.woff2",
] as const;
const fontFiles = [...roleFontFiles, ...legacyFontFiles] as const;
const licenseFiles = [
  "FamiljenGrotesk-OFL.txt",
  "Figtree-OFL.txt",
  "Inter-OFL.txt",
  "JetBrainsMono-OFL.txt",
  "SplineSansMono-OFL.txt",
] as const;

beforeAll(() => {
  if (!existsSync("dist/fonts.css"))
    throw new Error("dist/fonts.css not found. Run npm run build first.");
});

describe("fonts.css", () => {
  const css = read("dist/fonts.css");
  const urls = [...css.matchAll(/url\("([^"]+)"\)/g)].map((match) => match[1] ?? "");

  it("points every face at an existing dist asset", () => {
    const missing = urls.filter((url) => !existsSync(join("dist", url)));
    expect(missing, `fonts.css references missing files: ${missing.join(", ")}`).toEqual([]);
  });

  it("uses only latin woff2 subset files", () => {
    expect(urls.every((url) => url.endsWith(".woff2"))).toBe(true);
    expect(urls.every((url) => url.includes("latin"))).toBe(true);
    expect(urls.sort()).toEqual(fontFiles.map((file) => `fonts/${file}`).sort());
  });

  it("declares every face with font-display swap", () => {
    expect(css.match(/@font-face/g)).toHaveLength(fontFiles.length);
    expect(css.match(/font-display: swap;/g)).toHaveLength(fontFiles.length);
    expect(css).toContain("font-style: italic;");
  });

  it("serves each role under its MK name, from the real font's files", () => {
    const face = (family: string, file: string) =>
      new RegExp(`font-family: "${family}";[^}]*url\\("fonts/${file}"\\)`);
    expect(css).toMatch(face("MK Display", "familjen-grotesk-latin-400-normal.woff2"));
    expect(css).toMatch(face("MK Sans", "figtree-latin-400-normal.woff2"));
    expect(css).toMatch(face("MK Mono", "spline-sans-mono-latin-400-normal.woff2"));
  });

  it("keeps the Inter and JetBrains Mono faces for sites that name them (D56)", () => {
    expect(css).toContain('font-family: "Inter";');
    expect(css).toContain('font-family: "JetBrains Mono";');
  });
});

describe("font role tokens", () => {
  const tokens = read("dist/tokens.css");

  it("expose only the MK role names, never a real font name", () => {
    for (const role of ["display", "sans", "mono"]) {
      expect(tokens, `--mk-font-family-${role} is missing`).toMatch(
        new RegExp(`--mk-font-family-${role}: 'MK (Display|Sans|Mono)',`),
      );
    }
    for (const name of ["Inter", "JetBrains", "Familjen", "Figtree", "Spline"]) {
      expect(tokens, `tokens.css must not name ${name}: use the MK role names (D56)`).not.toContain(
        name,
      );
    }
  });
});

describe("font assets", () => {
  it("ships only the expected font files in dist/fonts", () => {
    expect(readdirSync("dist/fonts").sort()).toEqual([...fontFiles].sort());
  });

  it("ships an OFL text for each family", () => {
    expect(readdirSync("dist/LICENSES").sort()).toEqual([...licenseFiles].sort());
    for (const file of licenseFiles) {
      expect(read(join("dist/LICENSES", file))).toContain("SIL OPEN FONT LICENSE Version 1.1");
    }
  });
});
