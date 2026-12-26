import { expect, test, type Page, type Route } from "@playwright/test";

const API = "https://millemorales-api.terravidhal.me";
const VIDEO_URL = "https://vimeo.com/123456789";
const STORAGE_KEY = "mille-morales.settings";

type JsonObject = Record<string, unknown>;

async function readStoredSettings(page: Page): Promise<JsonObject> {
  const raw = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    STORAGE_KEY,
  );
  expect(raw).toBeTruthy();
  return JSON.parse(raw as string) as JsonObject;
}

async function mockApi(page: Page): Promise<{ body: JsonObject }> {
  const state: { body: JsonObject } = { body: {} };

  await page.route(`${API}/**`, async (route) => {
    await route.fulfill({ status: 404, body: "not mocked" });
  });

  await page.route("**/api/media", async (route: Route) => {
    const request = route.request();
    state.body = request.postDataJSON() as JsonObject;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        status: "tunnel",
        url: `${API}/tunnel?id=settings`,
        filename: "Settings.mp4",
      }),
    });
  });

  return state;
}

const sections = [
  "Apparence",
  "Accessibilité",
  "Vidéo",
  "Audio",
  "Métadonnées",
  "Enregistrement",
  "Sous-titres",
  "Avancé",
];

test.describe("persistent settings", () => {
  test("saves every section and restores it after a reload", async ({
    page,
  }) => {
    await page.goto("/fr/reglages");

    await expect(
      page.getByRole("heading", { level: 1, name: "Réglages" }),
    ).toBeVisible();
    for (const heading of sections) {
      await expect(
        page.getByRole("button", { name: heading, exact: true }),
      ).toBeVisible();
    }

    await page.getByRole("button", { name: "Vidéo", exact: true }).click();
    const quality = page.getByRole("radiogroup", {
      name: "Qualité préférée",
    });
    await expect(
      quality.getByRole("radio", { name: "1080p", exact: true }),
    ).toHaveAttribute("aria-checked", "true");
    await quality.getByRole("radio", { name: "720p", exact: true }).click();

    await expect(
      page.getByRole("status").filter({ hasText: "Réglages enregistrés" }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Accessibilité", exact: true })
      .click();
    const motion = page.getByRole("switch", {
      name: "Réduire les animations",
    });
    await expect(motion).toHaveAttribute("aria-checked", "false");
    await motion.click();
    await expect(motion).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("html")).toHaveAttribute(
      "data-reduce-motion",
      "true",
    );

    const transparency = page.getByRole("switch", {
      name: "Réduire la transparence",
    });
    await transparency.click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-reduce-transparency",
      "true",
    );

    await page.getByRole("button", { name: "Audio", exact: true }).click();
    const format = page.getByRole("radiogroup", { name: "Format préféré" });
    const bitrate = page.getByRole("radiogroup", { name: "Débit préféré" });
    await format
      .getByRole("radio", { name: "Meilleur", exact: true })
      .click();
    await expect(
      bitrate.getByRole("radio", { name: "128 kbps", exact: true }),
    ).toBeDisabled();
    await expect(
      page.getByText("Ce format garde son débit d'origine"),
    ).toBeVisible();

    await format.getByRole("radio", { name: "OGG", exact: true }).click();
    await expect(
      bitrate.getByRole("radio", { name: "320 kbps", exact: true }),
    ).toBeEnabled();
    await bitrate
      .getByRole("radio", { name: "320 kbps", exact: true })
      .click();

    await page
      .getByRole("button", { name: "Métadonnées", exact: true })
      .click();
    const metadata = page.getByRole("switch", {
      name: "Conserver les métadonnées",
    });
    await expect(metadata).toHaveAttribute("aria-checked", "true");
    await metadata.click();
    await expect(metadata).toHaveAttribute("aria-checked", "false");

    const stored = await readStoredSettings(page);
    expect(stored).toMatchObject({
      version: 6,
      language: "fr",
      accessibility: { reduceMotion: true, reduceTransparency: true },
      video: { quality: "720" },
      audio: { format: "ogg", bitrate: "320" },
      metadata: { enabled: false },
    });

    await page.reload();

    await page.getByRole("button", { name: "Vidéo", exact: true }).click();
    await expect(
      page
        .getByRole("radiogroup", { name: "Qualité préférée" })
        .getByRole("radio", { name: "720p", exact: true }),
    ).toHaveAttribute("aria-checked", "true");

    await page
      .getByRole("button", { name: "Accessibilité", exact: true })
      .click();
    await expect(
      page.getByRole("switch", { name: "Réduire les animations" }),
    ).toHaveAttribute("aria-checked", "true");
    await expect(
      page.getByRole("switch", { name: "Réduire la transparence" }),
    ).toHaveAttribute("aria-checked", "true");

    await page.getByRole("button", { name: "Audio", exact: true }).click();
    await expect(
      page
        .getByRole("radiogroup", { name: "Format préféré" })
        .getByRole("radio", { name: "OGG", exact: true }),
    ).toHaveAttribute("aria-checked", "true");
    await expect(
      page
        .getByRole("radiogroup", { name: "Débit préféré" })
        .getByRole("radio", { name: "320 kbps", exact: true }),
    ).toHaveAttribute("aria-checked", "true");

    await page
      .getByRole("button", { name: "Métadonnées", exact: true })
      .click();
    await expect(
      page.getByRole("switch", { name: "Conserver les métadonnées" }),
    ).toHaveAttribute("aria-checked", "false");
    await expect(page.locator("html")).toHaveAttribute(
      "data-reduce-motion",
      "true",
    );
    await expect(page.locator("html")).toHaveAttribute(
      "data-reduce-transparency",
      "true",
    );
  });

  test("applies, follows and persists the appearance theme", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/fr/reglages");

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveClass(/dark/);

    const theme = page.getByRole("radiogroup", { name: "Thème" });
    await expect(
      theme.getByRole("radio", { name: "Sombre", exact: true }),
    ).toHaveAttribute("aria-checked", "true");

    await theme.getByRole("radio", { name: "Clair", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect
      .poll(() =>
        page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      )
      .toBe("rgb(255, 255, 255)");

    expect((await readStoredSettings(page)).theme).toBe("light");

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    // The theme radios are client controls; wait until React owns them before
    // clicking so this test does not race hydration on a loaded machine.
    await page.waitForFunction(
      () => {
        const node = document.querySelector('[role="radio"]');
        return Boolean(
          node &&
            Object.keys(node).some((key) => key.startsWith("__reactProps")),
        );
      },
      null,
      { timeout: 15_000 },
    );

    await page.getByRole("radio", { name: "Sombre", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect
      .poll(() =>
        page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      )
      .toBe("rgb(10, 10, 11)");

    await page
      .getByRole("radio", { name: "Automatique", exact: true })
      .click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    expect((await readStoredSettings(page)).theme).toBe("auto");
  });

  test("paints the saved theme before hydration", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/fr");
    await page.evaluate(() => {
      window.localStorage.setItem(
        "mille-morales.settings",
        JSON.stringify({ version: 6, theme: "light" }),
      );
    });

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect
      .poll(() =>
        page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      )
      .toBe("rgb(255, 255, 255)");
  });

  test("navigates to the chosen language and remembers it", async ({
    page,
  }) => {
    await page.goto("/fr/reglages");

    await page
      .getByRole("button", { name: "Apparence", exact: true })
      .click();
    await page.getByRole("radio", { name: "English", exact: true }).click();

    await expect(page).toHaveURL(/\/en\/reglages$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("heading", { level: 1, name: "Settings" }),
    ).toBeVisible();

    const stored = await readStoredSettings(page);
    expect(stored.language).toBe("en");
  });

  test("uses the saved preferences for a media request", async ({ page }) => {
    const state = await mockApi(page);

    await page.goto("/fr/reglages");
    await page.getByRole("button", { name: "Vidéo", exact: true }).click();
    await page
      .getByRole("radiogroup", { name: "Qualité préférée" })
      .getByRole("radio", { name: "720p", exact: true })
      .click();

    await page
      .getByRole("button", { name: "Métadonnées", exact: true })
      .click();
    await page
      .getByRole("switch", { name: "Conserver les métadonnées" })
      .click();

    await page
      .getByRole("button", { name: "Enregistrement", exact: true })
      .click();
    await page
      .getByRole("switch", { name: "Tunnel systématique" })
      .click();

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    expect(state.body).toEqual({
      url: VIDEO_URL,
      downloadMode: "auto",
      videoQuality: "720",
      filenameStyle: "basic",
      disableMetadata: true,
      localProcessing: "disabled",
      alwaysProxy: true,
    });
  });

  test("shows every API quality and hides options no open service uses", async ({
    page,
  }) => {
    await page.goto("/fr/reglages");
    await page.getByRole("button", { name: "Vidéo", exact: true }).click();

    const quality = page.getByRole("radiogroup", {
      name: "Qualité préférée",
    });
    for (const label of [
      "Max",
      "2160p",
      "1440p",
      "1080p",
      "720p",
      "480p",
      "360p",
      "240p",
      "144p",
    ]) {
      await expect(
        quality.getByRole("radio", { name: label, exact: true }),
      ).toBeVisible();
    }
    await expect(
      quality.getByRole("radio", { name: "4320p", exact: true }),
    ).toHaveCount(0);

    await expect(
      page.getByRole("switch", { name: "Convertir les GIF sur X" }),
    ).toBeVisible();

    await expect(
      page.getByRole("radiogroup", { name: "Codec préféré" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("radiogroup", { name: "Conteneur préféré" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("switch", { name: "Autoriser le H.265" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Le codec et le conteneur restent cachés tant que YouTube est fermé",
      ),
    ).toBeVisible();

    await page.getByRole("button", { name: "Audio", exact: true }).click();
    await expect(
      page.getByRole("switch", { name: "Meilleur audio (YouTube)" }),
    ).toHaveCount(0);

    await page
      .getByRole("button", { name: "Enregistrement", exact: true })
      .click();
    await expect(
      page.getByRole("switch", { name: "Tunnel systématique" }),
    ).toBeVisible();
  });

  test("persists the GIF conversion preference for X", async ({ page }) => {
    await page.goto("/fr/reglages");
    await page.getByRole("button", { name: "Vidéo", exact: true }).click();

    const gif = page.getByRole("switch", { name: "Convertir les GIF sur X" });
    await expect(gif).toHaveAttribute("aria-checked", "true");
    await gif.click();
    await expect(gif).toHaveAttribute("aria-checked", "false");

    const stored = await readStoredSettings(page);
    expect(stored).toMatchObject({
      version: 6,
      video: { convertGif: false },
    });
  });

  test("opens the settings from the navigation", async ({ page }) => {
    await page.goto("/fr");
    await page.getByRole("link", { name: "Réglages", exact: true }).click();

    await expect(page).toHaveURL(/\/fr\/reglages$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Réglages" }),
    ).toBeVisible();
  });

  test("applies the filename style and the subtitle language", async ({
    page,
  }) => {
    const state = await mockApi(page);

    await page.goto("/fr/reglages");
    await page
      .getByRole("button", { name: "Enregistrement", exact: true })
      .click();
    const style = page.getByRole("radiogroup", { name: "Style du nom" });
    await style.getByRole("radio", { name: "Technique", exact: true }).click();
    await expect(page.getByText("Aperçu vidéo")).toBeVisible();
    await expect(
      page.getByText(
        "Exemple de média - Auteur (1080p, h264, youtube, dQw4w9WgXcQ).mp4",
      ),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Sous-titres", exact: true })
      .click();
    await page
      .getByLabel("Langue des sous-titres")
      .selectOption("fr");

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    expect(state.body).toMatchObject({
      filenameStyle: "nerdy",
      subtitleLang: "fr",
    });
  });
});
