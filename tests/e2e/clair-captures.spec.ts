import { mkdirSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

// After captures for the flat light/grey correction. They mirror the "avant"
// images kept in captures/clair/avant so the two sets can be compared file by
// file. No network call is made outside the local server.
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
    path: `captures/clair/apres/${name}.png`,
    fullPage: false,
  });
}

test.describe("clair after captures", () => {
  test("captures the light and dark results after the correction", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "captures run once with explicit viewports",
    );
    test.setTimeout(180_000);

    mkdirSync("captures/clair/apres", { recursive: true });
    await routeApi(page);

    for (const viewport of [
      { name: "1440", width: 1440, height: 1000 },
      { name: "390", width: 390, height: 844 },
    ]) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      for (const theme of ["light", "dark"] as const) {
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme });
        await page.goto("/fr");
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
        await expect(page.getByLabel("Lien de la vidéo ou du son")).toBeVisible();
        await expect(
          page.locator('img[src*="mm-mark-v3n.svg"]:visible').first(),
        ).toBeVisible();
        await shot(page, `home-fr-${viewport.name}-${theme}`);

        await page.locator("header").screenshot({
          path: `captures/clair/apres/header-${viewport.name}-fr-${theme}.png`,
        });

        if (viewport.name === "1440") {
          await page.goto("/fr/reglages");
          await page.waitForLoadState("domcontentloaded");
          await page
            .getByRole("button", { name: "Apparence", exact: true })
            .click();
          await shot(page, `reglages-apparence-fr-1440-${theme}`);

          if (theme === "light") {
            await page.goto("/fr/a-propos");
            await page.waitForLoadState("domcontentloaded");
            await shot(page, "a-propos-fr-1440-light");
          }
        }
      }
    }
  });
});
