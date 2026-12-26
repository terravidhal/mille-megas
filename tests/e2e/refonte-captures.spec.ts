import { expect, test, type Page } from "@playwright/test";

const VIDEO_URL = "https://vimeo.com/123456789";
const API = "https://millemorales-api.terravidhal.me";
const THUMB =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Crect width='160' height='160' fill='%231f1f27'/%3E%3Ccircle cx='80' cy='80' r='34' fill='%238b5cf6'/%3E%3C/svg%3E";

const viewports = [
  { name: "1440", width: 1440, height: 1000 },
  { name: "390", width: 390, height: 844 },
];

async function mockServices(page: Page) {
  await page.route("**/api/services", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        services: [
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
        ],
        source: "api",
        version: "11.8",
      }),
    });
  });
}

async function mockMedia(page: Page, response: unknown | undefined) {
  await page.unroute("**/api/media");
  await page.route("**/api/media", async (route) => {
    if (!response) {
      await route.fulfill({ status: 500, body: "no mock" });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(response),
    });
  });
}

async function shot(page: Page, name: string, viewport: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `captures/cobalt-like/${name}-${viewport}.png`,
    fullPage: false,
  });
}

async function gotoHome(page: Page) {
  await page.goto("/fr");
  await page.waitForLoadState("domcontentloaded");
  await expect(
    page.getByLabel("Lien de la vidéo ou du son"),
  ).toBeVisible();
}

test.describe("cobalt-like captures", () => {
  test("captures desktop 1440 and mobile 390", async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    test.skip(
      testInfo.project.name !== "desktop",
      "captures run once with explicit viewports",
    );

    await page.emulateMedia({
      reducedMotion: "reduce",
      colorScheme: "dark",
    });
    await mockServices(page);
    await page.route(`${API}/**`, async (route) => {
      await route.fulfill({ status: 404, body: "not mocked" });
    });

    for (const viewport of viewports) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      await mockMedia(page, undefined);
      await gotoHome(page);
      await shot(page, "home", viewport.name);

      await page
        .getByRole("button", { name: "Plateformes prises en charge" })
        .click();
      await expect(
        page.getByRole("dialog", { name: "Plateformes prises en charge" }),
      ).toBeVisible();
      await page.waitForTimeout(250);
      await shot(page, "services", viewport.name);

      await page.keyboard.press("Escape");
      await page
        .getByRole("button", { name: "File de traitement" })
        .click();
      await expect(
        page.getByRole("dialog", { name: "File de traitement" }),
      ).toBeVisible();
      await page.waitForTimeout(250);
      await shot(page, "queue-empty", viewport.name);
      await page.keyboard.press("Escape");

      await page
        .getByLabel("Lien de la vidéo ou du son")
        .fill(VIDEO_URL);
      await shot(page, "home-filled", viewport.name);

      await mockMedia(page, {
        status: "tunnel",
        url: `${API}/tunnel?id=demo`,
        filename: "Mille Mégas - extrait 01.mp4",
      });
      await page
        .getByRole("button", { name: "Récupérer le fichier" })
        .click();
      await expect(page.getByTestId("fetch-state")).toHaveAttribute(
        "data-state",
        "success",
      );
      await shot(page, "result", viewport.name);

      await page
        .getByRole("button", { name: "File de traitement" })
        .click();
      await expect(
        page.getByRole("dialog", { name: "File de traitement" }),
      ).toBeVisible();
      await page.waitForTimeout(250);
      await shot(page, "queue-filled", viewport.name);
      await page.keyboard.press("Escape");

      await mockMedia(page, {
        status: "picker",
        picker: [
          { type: "photo", url: "https://cdn.example/one.jpg", thumbUrl: THUMB },
          { type: "photo", url: "https://cdn.example/two.jpg", thumbUrl: THUMB },
          { type: "video", url: "https://cdn.example/three.mp4" },
          { type: "photo", url: "https://cdn.example/four.jpg", thumbUrl: THUMB },
        ],
        audio: "https://cdn.example/sound.mp3",
        audioFilename: "sound.mp3",
      });
      await page.goto("/fr");
      await page
        .getByLabel("Lien de la vidéo ou du son")
        .fill(VIDEO_URL);
      await page
        .getByRole("button", { name: "Récupérer le fichier" })
        .click();
      await expect(
        page.getByRole("heading", { name: "Plusieurs médias dans ce lien" }),
      ).toBeVisible();
      await shot(page, "picker", viewport.name);

      await page.goto("/fr/reglages");
      await page.waitForLoadState("domcontentloaded");
      const settingSections = [
        ["Apparence", "reglages-apparence"],
        ["Accessibilité", "reglages-accessibilite"],
        ["Vidéo", "reglages-video"],
        ["Audio", "reglages-audio"],
        ["Métadonnées", "reglages-metadonnees"],
        ["Enregistrement", "reglages-enregistrement"],
        ["Sous-titres", "reglages-sous-titres"],
        ["Traitement local", "reglages-traitement-local"],
        ["Avancé", "reglages-avance"],
      ] as const;

      for (const [label, name] of settingSections) {
        await page
          .getByRole("button", { name: label, exact: true })
          .click();
        await shot(page, name, viewport.name);
      }

      for (const [name, path] of [
        ["remux", "/fr/reparer"],
        ["journal", "/fr/journal"],
        ["faq", "/fr/faq"],
        ["communaute", "/fr/communaute"],
        ["mentions-legales", "/fr/mentions-legales"],
        ["a-propos", "/fr/a-propos"],
        ["conditions", "/fr/conditions"],
        ["credits", "/fr/credits"],
        ["statut", "/fr/statut"],
        ["infos-techniques", "/fr/infos-techniques"],
        ["not-found", "/fr/page-introuvable"],
      ] as const) {
        await page.goto(path);
        await page.waitForLoadState("domcontentloaded");
        await shot(page, name, viewport.name);
      }
    }
  });
});
