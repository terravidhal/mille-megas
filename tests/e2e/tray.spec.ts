import { expect, test } from "@playwright/test";

test.describe("drop tray", () => {
  test("lands the file in the tray and keeps the button in view", async ({
    page,
  }) => {
    let count = 0;
    await page.route("**/api/media", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "redirect",
          url: "https://example.com/a.mp4",
          filename: `film ${++count}.mp4`,
        }),
      }),
    );
    await page.goto("/fr");
    const tray = page.getByTestId("drop-tray");
    await expect(tray).toContainText("Le lien descend, le fichier reste.");

    const input = page.getByLabel("Lien de la vidéo ou du son");
    await input.fill("https://vimeo.com/123456789");
    await input.press("Enter");
    await expect(tray).toContainText("film 1.mp4");
    await expect(
      tray.getByRole("link", { name: "Télécharger le fichier" }),
    ).toBeInViewport();

    // The earlier file stays listed under the new one.
    await input.fill("https://vimeo.com/987654321");
    await input.press("Enter");
    await expect(tray).toContainText("film 2.mp4");
    await expect(tray.getByRole("listitem")).toHaveText("film 1.mp4");
  });

  test("does not announce an update on the first visit", async ({ page }) => {
    await page.goto("/fr");
    await page.evaluate(() => navigator.serviceWorker?.ready);
    await page.waitForTimeout(1500);
    await expect(page.getByTestId("update-banner")).toHaveCount(0);
  });
});
