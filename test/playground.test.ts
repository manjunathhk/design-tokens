import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { Script } from "node:vm";
import { beforeAll, describe, expect, it } from "vitest";
import { listDistFiles, uploadManifest } from "../scripts/upload-manifest.js";
import { CONTRAST_PAIRS } from "../src/contrast.js";
import {
  exportColorFiles,
  loadColorSources,
  resolveColorValue,
  type ColorSources,
} from "../src/playground-data.js";
import { playgroundHtml } from "../src/playground.js";
import { loadExamples } from "../src/specimen-examples.js";
import { loadTokens, type TokenSet } from "../src/tokens.js";

const read = (file: string) => readFileSync(file, "utf8");
const normalizeLf = (text: string) => text.replaceAll("\r\n", "\n");

beforeAll(() => {
  if (!existsSync("docs/playground.html")) {
    throw new Error("docs/playground.html not found. Run npm run build first.");
  }
});

describe("dev-only theme playground (D61)", () => {
  let html = "";
  let set: TokenSet;
  let sources: ColorSources;

  beforeAll(async () => {
    html = read("docs/playground.html");
    set = await loadTokens();
    sources = loadColorSources(set);
  });

  it("is generated with editor, contrast, swatches, examples, and export sections", () => {
    expect(html).toContain("<title>@manjunathhk/design-tokens theme playground (dev only)</title>");
    expect(html).toContain('id="editor"');
    expect(html).toContain('id="contrast"');
    expect(html).toContain('id="swatches"');
    expect(html).toContain('id="in-use"');
    expect(html).toContain('id="export"');
    expect(html).toContain("Tailwind scales (dev-only");
    expect(html).toContain("Not approved by D47");
    expect(html).toContain(`${CONTRAST_PAIRS.length} pairs per mode`);
  });

  it("inlines dist/controls.js and base.css and passes JS syntax check", () => {
    const head = /<head>([^]*?)<\/head>/.exec(html)?.[1] ?? "";
    expect(head).toContain(`<script>\n${read("dist/controls.js")}\n  </script>`);
    expect(html).toContain(read("src/base.css"));
    expect(html).toContain('data-mk-theme-choice="system"');
    expect(html).toContain("data-mk-width-toggle");
    expect(html).toContain("<main data-mk-container>");

    const scripts = [...html.matchAll(/<script>([^]*?)<\/script>/g)].map((m) => m[1] ?? "");
    expect(scripts.length).toBeGreaterThanOrEqual(3);
    for (const [index, body] of scripts.entries()) {
      expect(() => new Script(body, { filename: `playground-script-${index}.js` })).not.toThrow();
    }
  });

  it("renders every token-in-use preview iframe", () => {
    for (const group of loadExamples()) {
      for (const example of group.examples) {
        expect(html, `${group.id}/${example.id} preview`).toContain(
          `title="${group.title}: ${example.title} preview"`,
        );
      }
    }
  });

  it("rejects controls.js containing </script in playgroundHtml", () => {
    expect(() =>
      playgroundHtml(set, read("src/base.css"), "</script><script>alert(1)", [], sources),
    ).toThrow('dist/controls.js contains "</script"');
  });

  it("is gitignored, prettier-ignored, and never shipped in dist/, npm, CDN, or Pages", () => {
    expect(read(".gitignore").split(/\r?\n/)).toContain("docs/playground.html");
    expect(read(".prettierignore").split(/\r?\n/)).toContain("docs/playground.html");

    const distFiles = listDistFiles();
    expect(distFiles.some((f) => f.includes("playground"))).toBe(false);

    const manifest = uploadManifest(distFiles, set.version);
    expect(manifest.entries.some((e) => e.path.includes("playground"))).toBe(false);

    const [packReport] = JSON.parse(
      execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
        encoding: "utf8",
        shell: process.platform === "win32",
      }),
    ) as [{ files: { path: string }[] }];
    expect(packReport.files.some((f) => f.path.includes("playground"))).toBe(false);

    const releaseYml = read(".github/workflows/release.yml");
    expect(releaseYml).toContain("cp docs/index.html _site/index.html");
    expect(releaseYml).not.toContain("playground");
  });

  it("exports baseline DTCG JSON byte-for-byte identical to tokens/ sources", () => {
    const exported = exportColorFiles(sources);
    expect(exported.hasCustomHex).toBe(false);
    expect(exported.primitiveJson).toBe(normalizeLf(read("tokens/primitive/color.json")));
    expect(exported.lightJson).toBe(normalizeLf(read("tokens/semantic/color.light.json")));
    expect(exported.darkJson).toBe(normalizeLf(read("tokens/semantic/color.dark.json")));
  });

  it("exports minimal diff and custom hex warnings accurately", () => {
    const diff = exportColorFiles(
      sources,
      { light: { accent: { value: "{color.ember.800}" } } },
      true,
    );
    expect(diff.hasCustomHex).toBe(false);
    expect(JSON.parse(diff.lightJson)).toEqual({
      color: {
        accent: {
          $type: "color",
          $description: "links, highlights, primary actions",
          $value: "{color.ember.800}",
        },
      },
    });
    expect(JSON.parse(diff.darkJson)).toEqual({ color: {} });
    expect(diff.primitiveJson).toBe("{}\n");

    const custom = exportColorFiles(sources, {
      light: { "accent-subtle": { value: "#123456", alpha: 0.2 } },
    });
    expect(custom.hasCustomHex).toBe(true);
    const parsedLight = JSON.parse(custom.lightJson) as {
      color: Record<
        string,
        { $value: string; $extensions?: { "in.manjunathhk": { alpha: number } } }
      >;
    };
    expect(parsedLight.color["accent-subtle"]?.$value).toBe("{color.custom.light-accent-subtle}");
    expect(parsedLight.color["accent-subtle"]?.$extensions?.["in.manjunathhk"].alpha).toBe(0.2);

    const parsedPrim = JSON.parse(custom.primitiveJson) as {
      color: { custom?: Record<string, unknown> };
    };
    expect(parsedPrim.color.custom?.["light-accent-subtle"]).toEqual({ $value: "#123456" });

    const tailwindEdit = exportColorFiles(
      sources,
      { light: { accent: { value: "{color.amber.600}" } } },
      true,
    );
    expect(tailwindEdit.hasCustomHex).toBe(true);
    expect(JSON.parse(tailwindEdit.lightJson)).toEqual({
      color: {
        accent: {
          $type: "color",
          $description: "links, highlights, primary actions",
          $value: "{color.amber.600}",
        },
      },
    });
    expect(JSON.parse(tailwindEdit.primitiveJson)).toMatchObject({
      color: {
        amber: {
          "600": { $value: "#D97706" },
        },
      },
    });
  });

  it("reports precise errors for invalid hex values", () => {
    expect(() => resolveColorValue("not-a-hex")).toThrow(
      'Invalid hex colour "not-a-hex"; expected 6-digit #rrggbb.',
    );
    expect(() =>
      exportColorFiles(sources, { light: { accent: { value: "{color.missing.999}" } } }),
    ).toThrow(
      'color.accent (light) export value "{color.missing.999}" is neither a known primitive nor a 6-digit hex.',
    );
  });
});
