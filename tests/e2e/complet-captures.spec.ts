import { mkdirSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

// Produces the complete screenshot set in captures/complet: every page and the
// main states, in French and English, at 1440 and 390, in the light and dark
// themes. All API calls are mocked so no real media is downloaded.
const VIDEO_URL = "https://vimeo.com/123456789";
const API = "https://millemorales-api.terravidhal.me";
const THUMB =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Crect width='160' height='160' fill='%231f1f27'/%3E%3Ccircle cx='80' cy='80' r='34' fill='%238b5cf6'/%3E%3C/svg%3E";

const locales = ["fr", "en"] as const;
type CaptureLocale = (typeof locales)[number];

const themes = ["light", "dark"] as const;
type CaptureTheme = (typeof themes)[number];

const viewports = [
  { name: "1440", width: 1440, height: 1000 },
  { name: "390", width: 390, height: 844 },
];

let shotTheme: CaptureTheme = "light";

const labels = {
  fr: {
    input: "Lien de la vidéo ou du son",
    submit: "Récupérer le fichier",
    platforms: "Plateformes prises en charge",
    queue: "File de traitement",
    ask: "Choisir comment enregistrer",
    banner: "Une nouvelle version est disponible",
    sections: [
      ["Apparence", "apparence"],
      ["Accessibilité", "accessibilite"],
      ["Vidéo", "video"],
      ["Audio", "audio"],
      ["Métadonnées", "metadonnees"],
      ["Enregistrement", "enregistrement"],
      ["Sous-titres", "sous-titres"],
      ["Traitement local", "traitement-local"],
      ["Avancé", "avance"],
    ],
    customInstance: "Utiliser une instance personnalisée",
  },
  en: {
    input: "Video or audio link",
    submit: "Fetch the file",
    platforms: "Supported platforms",
    queue: "Processing queue",
    ask: "Choose how to save",
    banner: "A new version is available",
    sections: [
      ["Appearance", "apparence"],
      ["Accessibility", "accessibilite"],
      ["Video", "video"],
      ["Audio", "audio"],
      ["Metadata", "metadonnees"],
      ["Saving", "enregistrement"],
      ["Subtitles", "sous-titres"],
      ["Local processing", "traitement-local"],
      ["Advanced", "avance"],
    ],
    customInstance: "Use a custom instance",
  },
} as const;

const pages = [
  ["a-propos", "a-propos"],
  ["confidentialite", "confidentialite"],
  ["conditions", "conditions"],
  ["credits", "credits"],
  ["source", "source"],
  ["statut", "statut"],
  ["journal", "journal"],
  ["faq", "faq"],
  ["communaute", "communaute"],
  ["mentions-legales", "mentions-legales"],
  ["infos-techniques", "infos-techniques"],
  ["design", "design"],
] as const;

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

type MediaMock = unknown;

let media: MediaMock = null;
let mediaGate: Promise<void> | null = null;
let releaseMedia: () => void = () => {};
let serverVersion = "dev";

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
      body: JSON.stringify({ version: serverVersion }),
    });
  });

  await page.route("**/api/media", async (route) => {
    if (mediaGate) await mediaGate;
    if (media === null) {
      await route.fulfill({ status: 500, body: "no mock" });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(media),
    });
  });

  await page.route(/millemorales-api\.terravidhal\.me/, async (route) => {
    await route.fulfill({ status: 404, body: "not mocked" });
  });
}

async function shot(
  page: Page,
  name: string,
  locale: CaptureLocale,
  viewport: string,
) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `captures/complet/${name}-${locale}-${viewport}-${shotTheme}.png`,
    fullPage: false,
  });
}

async function storeTheme(page: Page, theme: CaptureTheme) {
  await page.evaluate((value) => {
    let settings: Record<string, unknown> = {};
    try {
      const raw = window.localStorage.getItem("mille-morales.settings");
      settings = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    } catch {
      settings = {};
    }
    settings.version = 6;
    settings.theme = value;
    window.localStorage.setItem(
      "mille-morales.settings",
      JSON.stringify(settings),
    );
  }, theme);
}

async function waitForHydration(page: Page) {
  // The captures click real client controls (platforms, queue, settings), so
  // wait until React has attached its props to a header control before acting.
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

async function gotoHome(page: Page, locale: CaptureLocale) {
  await page.goto(`/${locale}`);
  await page.waitForLoadState("domcontentloaded");
  await expect(page.getByLabel(labels[locale].input)).toBeVisible();
  await waitForHydration(page);
}

async function submit(page: Page, locale: CaptureLocale, url = VIDEO_URL) {
  await page.getByLabel(labels[locale].input).fill(url);
  await page.locator('form button[type="submit"]').click();
}

async function openQueue(page: Page, locale: CaptureLocale) {
  await page.getByRole("button", { name: labels[locale].queue }).click();
  await expect(
    page.getByRole("dialog", { name: labels[locale].queue }),
  ).toBeVisible();
  await page.waitForTimeout(250);
}

async function captureStates(
  page: Page,
  locale: CaptureLocale,
  viewport: string,
) {
  media = null;
  mediaGate = null;
  releaseMedia = () => {};

  await gotoHome(page, locale);
  await shot(page, "home", locale, viewport);

  await page.getByRole("button", { name: labels[locale].platforms }).click();
  await expect(
    page.getByRole("dialog", { name: labels[locale].platforms }),
  ).toBeVisible();
  await page.waitForTimeout(250);
  await shot(page, "services", locale, viewport);
  await page.keyboard.press("Escape");

  await openQueue(page, locale);
  await shot(page, "queue-empty", locale, viewport);
  await page.keyboard.press("Escape");

  await page.getByLabel(labels[locale].input).fill(VIDEO_URL);
  await shot(page, "home-filled", locale, viewport);

  await gotoHome(page, locale);
  media = {
    status: "tunnel",
    url: `${API}/tunnel?id=demo`,
    filename: "Mille Mégas - extrait 01.mp4",
  };
  mediaGate = new Promise<void>((resolve) => {
    releaseMedia = resolve;
  });
  await submit(page, locale);
  await expect(page.getByTestId("loading-state")).toBeVisible();
  await shot(page, "home-loading", locale, viewport);
  releaseMedia();
  releaseMedia = () => {};
  mediaGate = null;
  await expect(page.getByTestId("fetch-state")).toHaveAttribute(
    "data-state",
    "success",
  );
  await shot(page, "result-tunnel", locale, viewport);

  await openQueue(page, locale);
  await shot(page, "queue-filled", locale, viewport);
  await page.keyboard.press("Escape");

  await gotoHome(page, locale);
  media = {
    status: "redirect",
    url: `${API}/redirect?id=demo`,
    filename: "Mille Mégas - extrait 02.mp3",
  };
  await submit(page, locale);
  await expect(page.getByTestId("fetch-state")).toHaveAttribute(
    "data-state",
    "success",
  );
  await shot(page, "result-redirect", locale, viewport);

  await gotoHome(page, locale);
  media = {
    status: "picker",
    picker: [
      { type: "photo", url: "https://cdn.example/one.jpg", thumbUrl: THUMB },
      { type: "photo", url: "https://cdn.example/two.jpg", thumbUrl: THUMB },
      { type: "video", url: "https://cdn.example/three.mp4" },
      { type: "photo", url: "https://cdn.example/four.jpg", thumbUrl: THUMB },
    ],
    audio: "https://cdn.example/sound.mp3",
    audioFilename: "sound.mp3",
  };
  await submit(page, locale);
  await expect(page.getByRole("heading", { name: /Plusieurs médias|Several media/ })).toBeVisible();
  await shot(page, "picker", locale, viewport);

  await gotoHome(page, locale);
  media = null;
  await submit(page, locale, "pas un lien");
  await expect(page.getByRole("alert").first()).toBeVisible();
  await shot(page, "error-invalid", locale, viewport);

  await gotoHome(page, locale);
  await submit(page, locale, "https://www.youtube.com/watch?v=demo");
  await expect(page.getByRole("alert").first()).toBeVisible();
  await shot(page, "error-closed", locale, viewport);

  await gotoHome(page, locale);
  await submit(page, locale, "https://example.com/video");
  await expect(page.getByRole("alert").first()).toBeVisible();
  await shot(page, "error-unsupported", locale, viewport);

  await gotoHome(page, locale);
  media = { status: "error", error: { code: "content.video.private" } };
  await submit(page, locale);
  await expect(page.getByRole("alert").first()).toBeVisible();
  await shot(page, "error-content", locale, viewport);

  await gotoHome(page, locale);
  media = {
    status: "local-processing",
    tunnel: [`${API}/tunnel?id=video`, `${API}/tunnel?id=audio`],
    output: { type: "video", filename: "assemble.mp4" },
  };
  await submit(page, locale);
  await expect(page.getByRole("alert").first()).toBeVisible();
  await shot(page, "error-local", locale, viewport);

  await gotoHome(page, locale);
  await page.evaluate(
    (theme) =>
      window.localStorage.setItem(
        "mille-morales.settings",
        JSON.stringify({ version: 5, theme, save: { method: "ask" } }),
      ),
    shotTheme,
  );
  await page.reload();
  media = {
    status: "tunnel",
    url: `${API}/tunnel?id=demo`,
    filename: "Mille Mégas - extrait 03.mp4",
  };
  await submit(page, locale);
  await expect(page.getByTestId("fetch-state")).toHaveAttribute(
    "data-state",
    "success",
  );
  await page.getByRole("button", { name: labels[locale].ask }).click();
  await expect(
    page.getByRole("dialog", { name: /Comment enregistrer|How do you want/ }),
  ).toBeVisible();
  await shot(page, "save-dialog", locale, viewport);
  await page.keyboard.press("Escape");
  await page.evaluate(() => window.localStorage.clear());
  await storeTheme(page, shotTheme);

  await gotoHome(page, locale);
  serverVersion = "beta-2";
  await page.reload();
  await expect(page.getByText(labels[locale].banner)).toBeVisible();
  await shot(page, "update-banner", locale, viewport);
  serverVersion = "dev";

  await gotoHome(page, locale);
  await page.locator('button[aria-keyshortcuts="?"]').click();
  await expect(
    page.getByRole("dialog", { name: /Raccourcis clavier|Keyboard shortcuts/ }),
  ).toBeVisible();
  await shot(page, "shortcuts", locale, viewport);
  await page.keyboard.press("Escape");
}

async function captureSettings(
  page: Page,
  locale: CaptureLocale,
  viewport: string,
) {
  await page.goto(`/${locale}/reglages`);
  await page.waitForLoadState("domcontentloaded");
  await waitForHydration(page);

  for (const [label, name] of labels[locale].sections) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await shot(page, `reglages-${name}`, locale, viewport);
  }

  await page
    .getByRole("switch", { name: labels[locale].customInstance })
    .click();
  await page
    .getByPlaceholder(/exemple\.org|example\.org/)
    .fill("https://instance.example.org");
  await shot(page, "reglages-avance-instance", locale, viewport);
  await page.evaluate(() => window.localStorage.clear());
  await storeTheme(page, shotTheme);
}

async function captureRemux(
  page: Page,
  locale: CaptureLocale,
  viewport: string,
) {
  await page.goto(`/${locale}/reparer`);
  await page.waitForLoadState("domcontentloaded");
  await waitForHydration(page);
  await shot(page, "remux", locale, viewport);

  await page.getByTestId("repair-input").setInputFiles([
    { name: "extrait.mp4", mimeType: "video/mp4", buffer: Buffer.from("demo") },
    { name: "musique.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("demo") },
  ]);
  await shot(page, "remux-files", locale, viewport);
}

async function capturePages(
  page: Page,
  locale: CaptureLocale,
  viewport: string,
) {
  for (const [slug, name] of pages) {
    await page.goto(`/${locale}/${slug}`);
    await page.waitForLoadState("domcontentloaded");
    await shot(page, name, locale, viewport);
  }

  await page.goto(`/${locale}/page-introuvable`);
  await page.waitForLoadState("domcontentloaded");
  await shot(page, "not-found", locale, viewport);
}

test.describe("complete captures", () => {
  test("captures every page and state in FR/EN at 1440 and 390", async ({
    page,
  }, testInfo) => {
    test.setTimeout(1_800_000);
    test.skip(
      testInfo.project.name !== "desktop",
      "captures run once with explicit viewports",
    );

    mkdirSync("captures/complet", { recursive: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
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
        shotTheme = theme;

        for (const locale of locales) {
          await page.goto(`/${locale}`);
          await page.evaluate(() => window.localStorage.clear());
          await storeTheme(page, theme);

          await captureStates(page, locale, viewport.name);
          await captureSettings(page, locale, viewport.name);
          await captureRemux(page, locale, viewport.name);
          await capturePages(page, locale, viewport.name);
        }
      }
    }
  });
});
