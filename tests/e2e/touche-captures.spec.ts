import { mkdirSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

// Final identity captures for the "touche" pass: accueil, réglages, file and
// à propos, in French and English, at 1440 and 390, in the dark default and the
// light option, with reduced motion so the frames are stable. Every API call is
// mocked; no real media is downloaded.
const viewports = [
  { name: "1440", width: 1440, height: 1000 },
  { name: "390", width: 390, height: 844 },
];

const themes = ["dark", "light"] as const;
const locales = ["fr", "en"] as const;

const labels = {
  fr: {
    input: "Lien de la vidéo ou du son",
    queue: "File de traitement",
  },
  en: {
    input: "Video or audio link",
    queue: "Processing queue",
  },
} as const;

const API = "https://millemorales-api.terravidhal.me";
const VIDEO_URL = "https://vimeo.com/123456789";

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

  await page.route("**/api/media", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        status: "tunnel",
        url: `${API}/tunnel?id=demo`,
        filename: "Mille Mégas - extrait 01.mp4",
      }),
    });
  });

  await page.route(/millemorales-api\.terravidhal\.me/, async (route) => {
    await route.fulfill({ status: 404, body: "not mocked" });
  });
}

async function shot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `captures/touche/${name}.png`,
    fullPage: false,
  });
}

async function waitForHydration(page: Page) {
  await page.waitForFunction(
    () => {
      const node = document.querySelector("header button");
      return Boolean(
        node &&
          Object.keys(node).some((key) => key.startsWith("__reactProps")),
      );
    },
    null,
    { timeout: 15_000 },
  );
}

test.describe("touche captures", () => {
  test("captures accueil, réglages, file and à propos in FR/EN, dark and light", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop",
      "captures run once with explicit viewports",
    );
    test.setTimeout(300_000);

    mkdirSync("captures/touche", { recursive: true });
    await routeApi(page);

    for (const viewport of viewports) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      for (const theme of themes) {
        await page.emulateMedia({
          reducedMotion: "reduce",
          colorScheme: theme,
        });

        for (const locale of locales) {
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
          await expect(page.locator("body")).toHaveCSS(
            "background-color",
            theme === "dark" ? "rgb(10, 10, 11)" : "rgb(255, 255, 255)",
          );
          await waitForHydration(page);

          await shot(page, `accueil-${locale}-${viewport.name}-${theme}`);

          await page.getByLabel(labels[locale].input).fill(VIDEO_URL);
          await page.locator('form button[type="submit"]').click();
          await expect(page.getByTestId("fetch-state")).toHaveAttribute(
            "data-state",
            "success",
          );
          await page
            .getByRole("button", { name: labels[locale].queue })
            .click();
          await expect(
            page.getByRole("dialog", { name: labels[locale].queue }),
          ).toBeVisible();
          await page.waitForTimeout(250);
          await shot(page, `file-${locale}-${viewport.name}-${theme}`);
          await page.keyboard.press("Escape");

          await page.goto(`/${locale}/reglages`);
          await page.waitForLoadState("domcontentloaded");
          await waitForHydration(page);
          await shot(
            page,
            `reglages-${locale}-${viewport.name}-${theme}`,
          );

          await page.goto(`/${locale}/a-propos`);
          await page.waitForLoadState("domcontentloaded");
          await shot(
            page,
            `a-propos-${locale}-${viewport.name}-${theme}`,
          );
        }
      }
    }
  });
});
