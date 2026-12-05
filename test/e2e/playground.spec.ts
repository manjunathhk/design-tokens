import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

const PLAYGROUND = pathToFileURL(resolve("docs/playground.html")).href;
const normalizeLf = (text: string) => text.replaceAll("\r\n", "\n");

for (const colorScheme of ["light", "dark"] as const) {
  for (const [label, viewport] of [
    ["phone", { width: 375, height: 812 }],
    ["desktop", { width: 1280, height: 900 }],
  ] as const) {
    test(`playground fits at ${label} width in OS ${colorScheme} without errors`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));

      await page.emulateMedia({ colorScheme });
      await page.setViewportSize(viewport);
      await page.goto(PLAYGROUND);
      await page.waitForLoadState("load");
      await page.waitForTimeout(250);

      const scrollY = await page.evaluate(() => window.scrollY);
      expect(scrollY, "initial scroll position stays at top").toBe(0);

      const pageOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(pageOverflow, "horizontal page scroll").toBeLessThanOrEqual(0);
      expect(errors, "page errors").toEqual([]);
    });
  }
}

test("editing semantic tokens updates swatches, preview iframes, contrast, and JSON export live", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(PLAYGROUND);
  await page.waitForLoadState("load");

  // Baseline export matches tokens/semantic/color.light.json.
  const lightCopyButton = page.locator('[aria-label="Copy tokens/semantic/color.light.json"]');
  const expectedBaseline = normalizeLf(readFileSync("tokens/semantic/color.light.json", "utf8"));
  expect(await lightCopyButton.getAttribute("data-copy")).toBe(expectedBaseline);

  // Change light color.accent to rose.800 (#9F1239) via the visual colour picker popover.
  await page.click('[data-picker-trigger="light:accent"]');
  await expect(page.locator("#swatch-popover")).toBeVisible();
  await page.click('#swatch-popover [data-pick-ref="{color.rose.800}"]');
  await expect(page.locator("#swatch-popover")).toBeHidden();

  await expect(page.locator("#modified-count")).toHaveText("1 modified");
  await expect(page.locator('[data-picker-label="light:accent"]')).toHaveText("rose.800");
  await expect(page.locator('[data-resolved="light:accent"]')).toHaveText("#9F1239");
  await expect(page.locator('[data-swatch="light:accent"] [data-swatch-value]')).toHaveText(
    "#9F1239",
  );

  // Live sticky preview canvas and preview iframe pick up the new --mk-color-accent immediately.
  const canvasAccent = await page
    .locator("#live-canvas")
    .evaluate((el) => getComputedStyle(el).getPropertyValue("--mk-color-accent").trim());
  expect(canvasAccent.toUpperCase()).toBe("#9F1239");

  const frameAccent = await page
    .locator('iframe[title="Actions: Button variants preview"]')
    .evaluate((frame) => {
      const doc = (frame as HTMLIFrameElement).contentDocument;
      return doc
        ? getComputedStyle(doc.documentElement).getPropertyValue("--mk-color-accent").trim()
        : "";
    });
  expect(frameAccent.toUpperCase()).toBe("#9F1239");

  // Break contrast intentionally: set light color.text to ivory.50 (#FBF8F2) on ivory.100 (#F4EFE6).
  await page.click('[data-picker-trigger="light:text"]');
  await page.click('#swatch-popover [data-pick-ref="{color.ivory.50}"]');
  await expect(page.locator("#mini-headroom")).toContainText("failing");
  await expect(page.locator('[data-contrast-summary="light"]')).toContainText("pairs fail");
  await expect(page.locator("#headroom-summary")).toContainText("failing");

  // Exported light JSON reflects edits and keeps $description + $extensions alpha.
  const exportedLight = JSON.parse((await lightCopyButton.getAttribute("data-copy")) ?? "{}") as {
    color: Record<
      string,
      {
        $value: string;
        $description?: string;
        $extensions?: { "in.manjunathhk": { alpha: number } };
      }
    >;
  };
  expect(exportedLight.color.accent?.$value).toBe("{color.rose.800}");
  expect(exportedLight.color.accent?.$description).toBe("links, highlights, primary actions");
  expect(exportedLight.color["accent-subtle"]?.$extensions?.["in.manjunathhk"].alpha).toBe(0.14);
  expect(exportedLight.color["grid-line"]?.$extensions?.["in.manjunathhk"].alpha).toBe(0.05);

  await lightCopyButton.click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(normalizeLf(copied)).toBe(await lightCopyButton.getAttribute("data-copy"));

  // Reset all restores baseline state.
  await page.click("#reset-all");
  await expect(page.locator("#modified-count")).toHaveText("0 modified");
  await expect(page.locator('[data-contrast-summary="light"]')).toContainText("pairs pass");
  expect(await lightCopyButton.getAttribute("data-copy")).toBe(expectedBaseline);
});

test("colour wheel, hex input, and Tailwind scales are always available and trigger D47 warnings", async ({
  page,
}) => {
  await page.goto(PLAYGROUND);
  await page.waitForLoadState("load");

  const warning = page.locator("#custom-hex-warning");
  const firstBadge = page.locator("[data-custom-badge]").first();
  await expect(warning).toBeHidden();
  await expect(firstBadge).toBeHidden();

  // Direct inline hex input is always visible without toggling a gate.
  await page.fill('[data-hex-input="dark:accent"]', "#123456");
  await expect(warning).toBeVisible();
  await expect(page.locator('[data-custom-badge="dark:accent"]')).toBeVisible();
  await expect(page.locator("#export-custom-warning")).toBeVisible();

  const primitiveButton = page.locator('[aria-label="Copy tokens/primitive/color.json"]');
  const primitiveJson = JSON.parse((await primitiveButton.getAttribute("data-copy")) ?? "{}") as {
    color: { custom?: Record<string, { $value: string }> };
  };
  expect(primitiveJson.color.custom?.["dark-accent"]).toEqual({ $value: "#123456" });

  // Full Tailwind scales are available inside the popover and export under their scale group.
  await page.click('[data-picker-trigger="light:accent"]');
  await page.fill("#popover-search", "amber");
  await page.click('#popover-tailwind-scales [data-pick-ref="{color.amber.600}"]');
  await expect(page.locator('[data-picker-label="light:accent"]')).toHaveText("amber.600");
  await expect(page.locator('[data-custom-badge="light:accent"]')).toBeVisible();

  const withTailwind = JSON.parse((await primitiveButton.getAttribute("data-copy")) ?? "{}") as {
    color: { amber?: Record<string, { $value: string }> };
  };
  expect(withTailwind.color.amber?.["600"]).toEqual({ $value: "#D97706" });
});

test("theme switch and width toggle work via inlined controls.js", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(PLAYGROUND);
  await page.waitForLoadState("load");

  await page.click('[data-mk-theme-choice="dark"]');
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
  const frameTheme = await page
    .locator("iframe.preview")
    .first()
    .evaluate((f) => (f as HTMLIFrameElement).contentDocument?.documentElement.dataset.theme);
  expect(frameTheme).toBe("dark");

  const main = page.locator("main");
  const beforeWidth = await main.evaluate((el) => el.getBoundingClientRect().width);
  await page.click("#width-toggle");
  const afterWidth = await main.evaluate((el) => el.getBoundingClientRect().width);
  expect(afterWidth).toBeGreaterThan(beforeWidth);
});

test("role category filter hides non-matching rows", async ({ page }) => {
  await page.goto(PLAYGROUND);
  await page.waitForLoadState("load");

  await page.click('[data-group-filter-btn="status"]');
  await expect(page.locator('[data-role-row="bg"]')).toBeHidden();
  await expect(page.locator('[data-role-row="danger"]')).toBeVisible();

  await page.click('[data-group-filter-btn="all"]');
  await expect(page.locator('[data-role-row="bg"]')).toBeVisible();
});
