import { expect, test, type Page } from "@playwright/test";

const API = "https://millemorales-api.terravidhal.me";
const VIDEO_URL = "https://vimeo.com/123456789";

async function mockMedia(page: Page) {
  await page.route(`${API}/**`, async (route) => {
    await route.fulfill({ status: 404, body: "not mocked" });
  });
  await page.route("**/api/media", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        status: "tunnel",
        url: `${API}/tunnel?id=queue`,
        filename: "Queue test.mp4",
      }),
    });
  });
}

test.describe("app shell", () => {
  test("shows the five navigation entries", async ({ page }) => {
    await page.goto("/fr");

    const nav = page.getByRole("navigation", {
      name: "Navigation principale",
    });
    for (const label of [
      "Enregistrer",
      "Réparer",
      "Réglages",
      "Journal",
      "À propos",
    ]) {
      await expect(
        nav.getByRole("link", { name: label, exact: true }),
      ).toBeVisible();
    }
  });

  test("opens an empty processing queue", async ({ page }) => {
    await page.goto("/fr");
    await page
      .getByRole("button", { name: "File de traitement" })
      .click();

    const panel = page.getByRole("dialog", { name: "File de traitement" });
    await expect(panel).toBeVisible();
    await expect(
      panel.locator("p").filter({ hasText: "Rien pour l'instant" }),
    ).toBeVisible();
    await expect(
      panel.getByText("Collez un lien pour commencer."),
    ).toBeVisible();
  });

  test("adds a finished request to the queue", async ({ page }) => {
    await mockMedia(page);
    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();
    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "File de traitement" })
      .click();
    const panel = page.getByRole("dialog", { name: "File de traitement" });
    await expect(panel.getByText("Queue test.mp4")).toBeVisible();
    await expect(panel.getByText("Terminé", { exact: true })).toBeVisible();
  });

  test("reaches the remux and what's new pages", async ({ page }) => {
    await page.goto("/fr/reparer");
    await expect(
      page.getByRole("heading", { level: 1, name: "Réparer" }),
    ).toBeVisible();

    await page.goto("/fr/journal");
    await expect(
      page.getByRole("heading", { level: 1, name: "Journal des versions" }),
    ).toBeVisible();
  });
});
