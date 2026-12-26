import { expect, test, type Page, type Route } from "@playwright/test";

const API = "https://millemorales-api.terravidhal.me";
const VIDEO_URL = "https://vimeo.com/123456789";

async function mockResult(page: Page, filename = "Test video.mp4") {
  await page.route(`${API}/**`, async (route) => {
    await route.fulfill({ status: 404, body: "not mocked" });
  });

  await page.route("**/api/media", async (route: Route) => {
    if (route.request().method() !== "POST") {
      await route.fulfill({ status: 404, body: "not mocked" });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        status: "tunnel",
        url: `${API}/tunnel?id=video`,
        filename,
      }),
    });
  });

  await page.route(`${API}/tunnel?id=video`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "video/mp4",
      headers: { "Content-Disposition": `attachment; filename="${filename}"` },
      body: "fake media",
    });
  });
}

async function blur(page: Page) {
  await page.evaluate(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  });
}

test.describe("keyboard shortcuts", () => {
  test("focuses the link field with /", async ({ page }) => {
    await page.goto("/fr");
    await blur(page);

    // The shortcut exists once the page is interactive: press again until then.
    await expect(async () => {
      await page.keyboard.press("/");
      await expect(
        page.getByLabel("Lien de la vidéo ou du son"),
      ).toBeFocused({ timeout: 500 });
    }).toPass();
  });

  test("starts the fetch with Enter outside a control", async ({ page }) => {
    await mockResult(page);
    await page.goto("/fr");

    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await blur(page);
    await page.keyboard.press("Enter");

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
  });

  test("downloads the ready file with D", async ({ page }) => {
    await mockResult(page);
    await page.goto("/fr");

    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();
    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    await blur(page);
    const downloadPromise = page.waitForEvent("download");
    await page.keyboard.press("d");
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("Test video.mp4");
  });

  test("clears the form with Escape", async ({ page }) => {
    await page.goto("/fr");

    const input = page.getByLabel("Lien de la vidéo ou du son");
    await input.fill(VIDEO_URL);
    await page.keyboard.press("Escape");

    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();
  });

  test("opens and closes the accessible shortcut help with ?", async ({
    page,
  }) => {
    await page.goto("/fr");
    await blur(page);

    const dialog = page.getByRole("dialog", { name: "Raccourcis clavier" });
    // The key only works once the page is hydrated: press until it answers.
    await expect(async () => {
      await page.keyboard.press("?");
      await expect(dialog).toBeVisible({ timeout: 700 });
    }).toPass({ timeout: 10_000 });
    await expect(dialog.getByText("Aller au champ du lien")).toBeVisible();
    await expect(dialog.getByText("Télécharger le fichier prêt")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("opens the help from its button", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard help is hidden on touch screens");
    await page.goto("/fr");

    await page
      .getByRole("button", { name: "Afficher les raccourcis clavier" })
      .click();

    await expect(
      page.getByRole("dialog", { name: "Raccourcis clavier" }),
    ).toBeVisible();
  });
});
