import { mkdirSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

// The logo changed after o1: the crossing shadow is now a sharp clipPath band
// (#6041D6), not the old blurred gradient. These checks serve the new -v3n
// asset, make sure the page never loads the blurred -v3o file, and capture a
// zoom of the mark on the dark and light themes so the band can be inspected.
const settingsKey = "mille-morales.settings";

async function openTheme(page: Page, theme: string) {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme as "dark" | "light" });
  await page.goto("/fr");
  await page.evaluate(
    ({ key, value }) => {
      window.localStorage.clear();
      window.localStorage.setItem(key, JSON.stringify({ version: 6, theme: value }));
    },
    { key: settingsKey, value: theme },
  );
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    theme === "dark" ? "rgb(10, 10, 11)" : "rgb(255, 255, 255)",
  );
}

test.describe("sharp v3n logo", () => {
  test("serves the sharp mark and never the blurred v3o one", async ({ page }) => {
    const response = await page.request.get("/brand/mm-mark-v3n.svg");
    expect(response.status()).toBe(200);
    const svg = await response.text();
    expect(svg).toContain("clipPath");
    expect(svg).toContain("#6041D6");
    expect(svg).not.toMatch(/linearGradient|radialGradient|mask=/);

    await openTheme(page, "dark");
    await expect(
      page.locator('img[src*="mm-mark-v3n.svg"]:visible').first(),
    ).toBeVisible();
    await expect(page.locator('img[src*="-v3o"]')).toHaveCount(0);
  });

  test("captures a zoom of the crossing shadow in dark and light", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "captures run once with explicit viewports",
    );
    test.setTimeout(90_000);
    mkdirSync("captures/identite", { recursive: true });
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const theme of ["dark", "light"] as const) {
      await openTheme(page, theme);
      const background = theme === "dark" ? "#0a0a0b" : "#ffffff";
      const src = `${new URL(page.url()).origin}/brand/mm-mark-v3n.svg`;
      // Render the served mark alone on the theme background so the crossing
      // band can be inspected without the rest of the page overlapping it.
      await page.setContent(
        `<!doctype html><html><body style="margin:0">` +
          `<div id="mark-frame" style="display:inline-block;padding:48px;background:${background}">` +
          `<img alt="" src="${src}" style="display:block;height:420px;width:auto">` +
          `</div></body></html>`,
        { waitUntil: "load" },
      );
      const frame = page.locator("#mark-frame");
      await expect(frame.locator("img")).toBeVisible();
      await expect(frame.locator("img")).toHaveJSProperty("complete", true);
      await frame.screenshot({
        path: `captures/identite/mark-v3n-zoom-${theme}.png`,
      });
    }
  });
});
