import { expect, test, type Page, type Route } from "@playwright/test";

const API = "https://millemorales-api.terravidhal.me";
const VIDEO_URL = "https://vimeo.com/123456789";
const STORAGE_KEY = "mille-morales.settings";
const TUNNEL_URL = `${API}/tunnel?id=save`;

type JsonObject = Record<string, unknown>;

async function mockResult(page: Page): Promise<{ body: JsonObject }> {
  const state: { body: JsonObject } = { body: {} };

  await page.route(`${API}/**`, async (route) => {
    await route.fulfill({ status: 404, body: "not mocked" });
  });

  await page.route("**/api/media", async (route: Route) => {
    state.body = route.request().postDataJSON() as JsonObject;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        status: "tunnel",
        url: TUNNEL_URL,
        filename: "Save test.mp4",
      }),
    });
  });

  return state;
}

async function seedSettings(
  page: Page,
  patches: Record<string, unknown>,
): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key as string, JSON.stringify(value));
    },
    [STORAGE_KEY, { version: 2, language: "fr", ...patches }] as const,
  );
}

async function startFetch(page: Page): Promise<void> {
  await page.goto("/fr");
  await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
  await page.getByRole("button", { name: "Récupérer le fichier" }).click();
  await expect(
    page.getByRole("heading", { name: "Votre fichier est prêt" }),
  ).toBeVisible();
}

test.describe("saving methods", () => {
  test("asks how to save, then copies the link with the iOS guidance", async ({
    page,
  }) => {
    await seedSettings(page, { save: { method: "ask" } });
    await mockResult(page);

    await page.addInitScript(() => {
      Object.defineProperty(navigator, "userAgent", {
        configurable: true,
        get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
      });
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            (window as unknown as { __copied?: string }).__copied = text;
          },
        },
      });
    });

    await startFetch(page);

    await page
      .getByRole("button", { name: "Choisir comment enregistrer" })
      .click();

    const dialog = page.getByRole("dialog", { name: "Comment enregistrer ?" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Save test.mp4")).toBeVisible();
    await expect(
      dialog.getByText("Enregistrer sur iPhone ou iPad"),
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Copier le lien" }).click();

    await expect(
      page.getByRole("status").filter({ hasText: "Lien copié" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => (window as unknown as { __copied?: string }).__copied,
      ),
    ).toBe(TUNNEL_URL);
  });

  test("shares through the system menu when it is the preferred method", async ({
    page,
  }) => {
    await seedSettings(page, { save: { method: "share" } });
    await mockResult(page);

    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async (data: { url?: string }) => {
          (window as unknown as { __shared?: unknown }).__shared = data;
        },
      });
    });

    await startFetch(page);

    await page.getByRole("button", { name: "Partager le fichier" }).click();

    await expect(
      page.getByRole("status").filter({ hasText: "Fichier partagé" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => (window as unknown as { __shared?: { url?: string } }).__shared,
      ),
    ).toMatchObject({ url: TUNNEL_URL });
  });

  test("falls back to the choice dialog when sharing is unavailable", async ({
    page,
  }) => {
    await seedSettings(page, { save: { method: "share" } });
    await mockResult(page);

    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: undefined,
      });
    });

    await startFetch(page);

    await page
      .getByRole("button", { name: "Choisir comment enregistrer" })
      .click();

    await expect(
      page.getByRole("dialog", { name: "Comment enregistrer ?" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Télécharger" }),
    ).toBeVisible();
  });
});
