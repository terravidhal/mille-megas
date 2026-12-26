import { expect, test } from "@playwright/test";

test.describe("brand", () => {
  test("serves the v3n shadow mark, wordmark and Open Graph image", async ({
    page,
  }) => {
    for (const src of [
      "/brand/mm-mark-v3n.svg",
      "/brand/mm-wordmark-v2-fr.svg",
      "/brand/mm-wordmark-v2-en.svg",
    ]) {
      const response = await page.request.get(src);
      expect(response.status()).toBe(200);
    }

    await page.goto("/fr");
    await expect(
      page.locator('img[src*="mm-mark-v3n.svg"]').first(),
    ).toBeAttached();
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /mm-og-fr-v3n\.png/,
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      /mm-og-fr-v3n\.png/,
    );

    await page.goto("/en");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /mm-og-en-v3n\.png/,
    );
  });

  test("shows the v3n mark in both light and dark themes", async ({ page }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/fr");
      await page.evaluate((value) => {
        window.localStorage.setItem(
          "mille-morales.settings",
          JSON.stringify({ version: 6, theme: value }),
        );
      }, scheme);
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        scheme,
      );
      const mark = page.locator('img[src*="mm-mark-v3n.svg"]:visible').first();
      await expect(mark).toBeVisible();
      const naturalWidth = await mark.evaluate(
        (image: HTMLImageElement) => image.naturalWidth,
      );
      expect(naturalWidth).toBeGreaterThan(0);
    }
  });

  test("captures the header in French and English", async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "captures run once with explicit viewports",
    );
    test.setTimeout(60_000);
    await page.emulateMedia({
      reducedMotion: "reduce",
      colorScheme: "dark",
    });

    for (const viewport of [
      { name: "1440", width: 1440, height: 900 },
      { name: "390", width: 390, height: 844 },
    ]) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      for (const locale of ["fr", "en"] as const) {
        await page.goto(`/${locale}`);
        await page.evaluate(() => document.fonts.ready);
        await page.locator("header").screenshot({
          path: `captures/brand/header-${viewport.name}-${locale}.png`,
        });
      }
    }
  });
});
