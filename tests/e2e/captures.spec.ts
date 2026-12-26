import { expect, test } from "@playwright/test";

// Produces the documentation screenshots in docs/captures. These are the only
// tests that write files; they capture the home page on desktop and mobile, in
// French and English. No media is downloaded: the page is never submitted.
test.describe("documentation captures", () => {
  test("captures the home page in French and English", async ({
    page,
  }, testInfo) => {
    const project = testInfo.project.name;

    await page.emulateMedia({ colorScheme: "dark" });

    for (const locale of ["fr", "en"] as const) {
      await page.goto(`/${locale}`);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("html")).toHaveAttribute("lang", locale);

      if (locale === "en") {
        await expect(
          page.getByRole("heading", { name: "Paste a link, get the file." }),
        ).toBeVisible();
      }

      await page.screenshot({
        path: `docs/captures/home-${project}-${locale}.png`,
        fullPage: true,
      });
    }
  });
});
