import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import ts from "typescript";
import { banner, baseCss, indexCss, tokensCss, tokensScss } from "./css.js";
import { tokensDts, tokensJson, tokensMjs } from "./data.js";
import { copyFontAssets, fontOutput } from "./fonts.js";
import { loadColorSources } from "./playground-data.js";
import { playgroundHtml } from "./playground.js";
import { loadExamples } from "./specimen-examples.js";
import { specimenHtml } from "./specimen.js";
import { stylelintConfigDts, stylelintConfigMjs } from "./stylelint.js";
import { loadTokens } from "./tokens.js";

const set = await loadTokens();
const base = readFileSync("src/base.css", "utf8");
const fonts = fontOutput(set.version);
// controls.js (D54) is a classic script: types are stripped, nothing else changes.
const controls = ts.transpileModule(readFileSync("src/controls.ts", "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
  reportDiagnostics: true,
});
if (controls.diagnostics?.length) {
  throw new Error(
    `src/controls.ts: ${controls.diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, " ")).join("; ")}`,
  );
}
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
copyFontAssets("dist");
const controlsJs = `${banner(set.version)}
${controls.outputText}`;
const outputs: Record<string, string> = {
  "tokens.css": tokensCss(set),
  "base.css": baseCss(set, base),
  "fonts.css": fonts.css,
  "index.css": indexCss(set, fonts.body, base),
  "tokens.json": tokensJson(set),
  "tokens.mjs": tokensMjs(set),
  "stylelint.mjs": stylelintConfigMjs(set.version),
  "stylelint.d.ts": stylelintConfigDts(set.version),
  "tokens.d.ts": tokensDts(set),
  "_tokens.scss": tokensScss(set),
  "controls.js": controlsJs,
};
for (const [file, content] of Object.entries(outputs)) writeFileSync(`dist/${file}`, content);
mkdirSync("docs", { recursive: true });
const examples = loadExamples();
const colorSources = loadColorSources(set);
writeFileSync("docs/index.html", specimenHtml(set, base, controlsJs, examples));
writeFileSync(
  "docs/playground.html",
  playgroundHtml(set, base, controlsJs, examples, colorSources),
);
console.log(`Built @manjunathhk/design-tokens v${set.version} into dist/`);
