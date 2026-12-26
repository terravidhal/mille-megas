import { readFile } from "node:fs/promises";

import { expect, test, type Page, type Route } from "@playwright/test";

const API = "https://millemorales-api.terravidhal.me";
const CUSTOM = "https://instance.example";
const VIDEO_URL = "https://vimeo.com/123456789";
const STORAGE_KEY = "mille-morales.settings";

type JsonObject = Record<string, unknown>;

async function openAdvanced(page: Page) {
  await page.goto("/fr/reglages");
  await page.getByRole("button", { name: "Avancé", exact: true }).click();
}

async function mockProxy(page: Page, state?: { count: number }) {
  await page.route("**/api/media", async (route: Route) => {
    if (state) state.count += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        status: "tunnel",
        url: `${API}/tunnel?id=advanced`,
        filename: "Advanced.mp4",
      }),
    });
  });
}

async function readStored(page: Page): Promise<JsonObject | null> {
  const raw = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    STORAGE_KEY,
  );
  return raw ? (JSON.parse(raw) as JsonObject) : null;
}

test.describe("advanced settings", () => {
  test("reveals the custom instance fields and validates the address", async ({
    page,
  }) => {
    await openAdvanced(page);

    const custom = page.getByRole("switch", {
      name: "Utiliser une instance personnalisée",
    });
    await expect(custom).toHaveAttribute("aria-checked", "false");

    await custom.click();
    await expect(custom).toHaveAttribute("aria-checked", "true");
    await expect(
      page.getByText(
        "Avertissement : une instance personnalisée est un service tiers",
      ),
    ).toBeVisible();

    await page
      .getByLabel("Adresse de l'instance")
      .fill("javascript:alert(1)");
    await expect(page.getByText("Adresse invalide")).toBeVisible();

    await page.getByLabel("Adresse de l'instance").fill(CUSTOM);
    await expect(page.getByText("Adresse invalide")).toHaveCount(0);

    await page
      .getByRole("switch", { name: "Utiliser une clé d'accès" })
      .click();
    await page.getByLabel("Clé", { exact: true }).fill("secret-key");

    const stored = await readStored(page);
    expect(stored).toMatchObject({
      version: 6,
      advanced: {
        customInstance: true,
        instanceUrl: CUSTOM,
        useAccessKey: true,
        accessKey: "secret-key",
      },
    });
  });

  test("exports, imports, resets and clears the settings", async ({ page }) => {
    await openAdvanced(page);

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exporter", exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("mille-megas-settings.json");

    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const exported = JSON.parse(
      await readFile(filePath as string, "utf8"),
    ) as JsonObject;
    expect(exported.version).toBe(6);

    await page.getByTestId("settings-import-input").setInputFiles({
      name: "settings.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({
          version: 6,
          language: "fr",
          video: { quality: "360" },
          accessibility: { haptics: false, autoOpenQueue: true },
          advanced: {
            customInstance: true,
            instanceUrl: "https://imported.example",
            useAccessKey: false,
            accessKey: "",
          },
        }),
      ),
    });

    await expect(
      page.getByRole("status").filter({ hasText: "Réglages importés" }),
    ).toBeVisible();

    const imported = await readStored(page);
    expect(imported).toMatchObject({
      video: { quality: "360" },
      accessibility: { haptics: false, autoOpenQueue: true },
      advanced: { customInstance: true, instanceUrl: "https://imported.example" },
    });

    await page.getByRole("button", { name: "Vidéo", exact: true }).click();
    await expect(
      page
        .getByRole("radiogroup", { name: "Qualité préférée" })
        .getByRole("radio", { name: "360p", exact: true }),
    ).toHaveAttribute("aria-checked", "true");

    await page.getByRole("button", { name: "Avancé", exact: true }).click();
    await page.getByRole("button", { name: "Réinitialiser", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Confirmer" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Réglages réinitialisés" }),
    ).toBeVisible();

    const afterReset = await readStored(page);
    expect(afterReset).toMatchObject({
      video: { quality: "1080" },
      advanced: { customInstance: false, instanceUrl: "" },
    });

    await page
      .getByRole("button", { name: "Vider le cache", exact: true })
      .click();
    const cacheDialog = page.getByRole("dialog");
    await expect(cacheDialog).toBeVisible();
    await cacheDialog.getByRole("button", { name: "Confirmer" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Cache vidé" }),
    ).toBeVisible();
    expect(await readStored(page)).toBeNull();
  });

  test("sends requests straight to the custom instance with its key", async ({
    page,
  }) => {
    const calls: { url: string; authorization?: string; body: JsonObject }[] =
      [];

    await page.route(`${CUSTOM}/**`, async (route: Route) => {
      const request = route.request();
      calls.push({
        url: request.url(),
        authorization: request.headers()["authorization"],
        body: request.postDataJSON() as JsonObject,
      });
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "tunnel",
          url: `${CUSTOM}/tunnel?id=custom`,
          filename: "Custom.mp4",
        }),
      });
    });

    const proxy = { count: 0 };
    await mockProxy(page, proxy);

    await openAdvanced(page);
    await page
      .getByRole("switch", { name: "Utiliser une instance personnalisée" })
      .click();
    await page.getByLabel("Adresse de l'instance").fill(CUSTOM);
    await page
      .getByRole("switch", { name: "Utiliser une clé d'accès" })
      .click();
    await page.getByLabel("Clé", { exact: true }).fill("secret-key");

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    expect(proxy.count).toBe(0);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(`${CUSTOM}/`);
    expect(calls[0].authorization).toBe("Api-Key secret-key");
    expect(calls[0].body).toMatchObject({ url: VIDEO_URL });
  });

  test("opens the queue automatically only when asked", async ({ page }) => {
    await mockProxy(page);
    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();
    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog", { name: "File de traitement" }),
    ).toHaveCount(0);

    await page.goto("/fr/reglages");
    await page
      .getByRole("button", { name: "Accessibilité", exact: true })
      .click();
    await page
      .getByRole("switch", { name: "Ouvrir la file automatiquement" })
      .click();

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    const panel = page.getByRole("dialog", { name: "File de traitement" });
    await expect(panel).toBeVisible();
    await expect(panel.getByText("Advanced.mp4")).toBeVisible();
  });

  test("vibrates on a finished fetch when haptics are on", async ({ page }) => {
    await page.addInitScript(() => {
      const calls: number[] = [];
      (window as unknown as { __vibrations: number[] }).__vibrations = calls;
      Object.defineProperty(navigator, "vibrate", {
        configurable: true,
        value: () => {
          calls.push(1);
          return true;
        },
      });
    });

    await mockProxy(page);
    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();
    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    const calls = await page.evaluate(
      () => (window as unknown as { __vibrations: number[] }).__vibrations,
    );
    expect(calls.length).toBeGreaterThan(0);
  });
});

test.describe("technical info page", () => {
  test("shows version, API, browser and active settings", async ({ page }) => {
    await page.goto("/fr/infos-techniques");

    await expect(
      page.getByRole("heading", { level: 1, name: "Infos techniques" }),
    ).toBeVisible();
    await expect(page.getByText("Version du site")).toBeVisible();
    await expect(page.getByText("Via Mille Mégas")).toBeVisible();
    await expect(page.getByText(API, { exact: false }).first()).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Navigateur" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Réglages actifs" }),
    ).toBeVisible();
    await expect(page.locator("pre")).toContainText('"version": 6');
    await expect(page.locator("pre")).toContainText('"theme": "dark"');

    await page.goto("/fr/reglages");
    await page.getByRole("button", { name: "Avancé", exact: true }).click();
    await page
      .getByRole("switch", { name: "Utiliser une instance personnalisée" })
      .click();
    await page.getByLabel("Adresse de l'instance").fill(CUSTOM);
    await page
      .getByRole("switch", { name: "Utiliser une clé d'accès" })
      .click();
    await page.getByLabel("Clé", { exact: true }).fill("secret-key");

    await page.getByRole("link", { name: "Voir les infos techniques" }).click();
    await expect(page).toHaveURL(/\/fr\/infos-techniques$/);
    await expect(page.getByText("Instance personnalisée").first()).toBeVisible();
    await expect(page.getByText(CUSTOM, { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Utilisée", { exact: true })).toBeVisible();
    await expect(page.locator("pre")).toContainText('"accessKey": "***"');
  });
});
