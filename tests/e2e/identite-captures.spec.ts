import { mkdirSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

// Captures the new Mille Mégas identity: bold Outfit type, PrequelUI Animate
// icons, dark by default and light as an option. French and English, desktop
// 1440 and mobile 390, both themes, with reduced motion so the frames are
// stable. Every API call is mocked; no real media is downloaded.
const viewports = [
  { name: "1440", width: 1440, height: 1000 },
  { name: "390", width: 390, height: 844 },
];

const themes = ["dark", "light"] as const;
const locales = ["fr", "en"] as const;

const services = [
  "bilibili",
  "bluesky",
  "dailymotion",
  "facebook",
  "instagram",
  "loom",
  "medal",
  "newgrounds",
  "okru",
  "pinterest",
  "reddit",
  "rutube",
  "snapchat",
  "soundcloud",
  "streamable",
  "tiktok",
  "tumblr",
  "twitch",
  "twitter",
  "vimeo",
  "vk",
  "youtube",
];

async function routeApi(page: Page) {
  await page.route("**/api/services", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ services, source: "api", version: "11.8" }),
    });
  });

  await page.route("**/api/version", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ version: "dev" }),
    });
  });
}

async function shot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `captures/identite/${name}.png`,
    fullPage: false,
  });
}

test.describe("identity captures", () => {
  test("captures FR/EN at 1440 and 390 in dark and light", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "captures run once with explicit viewports",
    );
    test.setTimeout(240_000);

    mkdirSync("captures/identite", { recursive: true });
    await routeApi(page);

    for (const viewport of viewports) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      for (const theme of themes) {
        for (const locale of locales) {
          await page.emulateMedia({
            reducedMotion: "reduce",
            colorScheme: theme,
          });
          await page.goto(`/${locale}`);
          await page.evaluate((value) => {
            window.localStorage.clear();
            window.localStorage.setItem(
              "mille-morales.settings",
              JSON.stringify({ version: 6, theme: value }),
            );
          }, theme);
          await page.reload();
          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            theme,
          );
          // Wait for the paint as well as the attribute: a screenshot taken
          // between hydration and the first repaint can keep the old theme.
          await expect(page.locator("body")).toHaveCSS(
            "background-color",
            theme === "dark" ? "rgb(10, 10, 11)" : "rgb(255, 255, 255)",
          );
          await expect(
            page.locator('img[src*="mm-mark-v3n.svg"]:visible').first(),
          ).toBeVisible();

          await shot(page, `home-${locale}-${viewport.name}-${theme}`);
          await page.locator("header").screenshot({
            path: `captures/identite/header-${locale}-${viewport.name}-${theme}.png`,
          });

          await page.goto(`/${locale}/design`);
          await expect(
            page.getByRole("heading", { level: 1 }).first(),
          ).toBeVisible();
          await shot(page, `design-${locale}-${viewport.name}-${theme}`);
        }
      }
    }
  });
});
