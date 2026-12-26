import { expect, test } from "@playwright/test";

test.describe("update banner", () => {
  test("appears when the server reports a newer build", async ({ page }) => {
    await page.route("**/api/version", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ version: "next-build" }),
      });
    });

    await page.goto("/fr");

    const banner = page.getByTestId("update-banner");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("Une nouvelle version est disponible");
    await expect(
      banner.getByRole("button", { name: "Recharger" }),
    ).toBeVisible();

    await banner.getByRole("button", { name: "Plus tard" }).click();
    await expect(banner).toHaveCount(0);
  });

  test("shows when a service worker announces an update", async ({ page }) => {
    await page.goto("/fr");
    await expect(
      page.getByLabel("Lien de la vidéo ou du son"),
    ).toBeVisible();

    await page.evaluate(() => {
      const event = new CustomEvent("mille-megas:sw-update", {
        detail: "service-worker",
      });
      const timer = window.setInterval(
        () => window.dispatchEvent(event),
        50,
      );
      window.setTimeout(() => window.clearInterval(timer), 1_500);
    });

    const banner = page.getByTestId("update-banner");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("Une nouvelle version est disponible");
  });

  test("stays hidden when the version check fails", async ({ page }) => {
    await page.route("**/api/version", async (route) => {
      await route.fulfill({ status: 503, body: "unavailable" });
    });

    await page.goto("/fr");
    await page.waitForTimeout(300);

    await expect(page.getByTestId("update-banner")).toHaveCount(0);
  });
});
