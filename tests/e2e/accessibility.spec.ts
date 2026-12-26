import { expect, test } from "@playwright/test";

test.describe("accessibility", () => {
  test("offers a skip link to the main content", async ({ page }) => {
    await page.goto("/fr");

    const skip = page.getByRole("link", { name: "Aller au contenu" });
    await page.keyboard.press("Tab");
    await expect(skip).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("translates the skip link and keeps one main landmark", async ({
    page,
  }) => {
    await page.goto("/en");

    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toHaveCount(1);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("#main-content")).toHaveCount(1);
  });
});
