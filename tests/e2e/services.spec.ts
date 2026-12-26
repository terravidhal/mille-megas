import { expect, test, type Page } from "@playwright/test";

async function openServices(page: Page) {
  await page
    .getByRole("button", { name: "Plateformes prises en charge" })
    .click();
  return page.getByTestId("service-list");
}

test.describe("service list", () => {
  test("shows the services reported by the API through the proxy", async ({
    page,
  }) => {
    await page.route("**/api/services", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          services: ["vimeo", "soundcloud"],
          source: "api",
          version: "11.8",
        }),
      });
    });

    await page.goto("/fr");
    const list = await openServices(page);

    await expect(list).toHaveAttribute("data-source", "api");
    await expect(list.getByText("Vimeo", { exact: true })).toBeVisible();
    await expect(list.getByText("SoundCloud", { exact: true })).toBeVisible();
    await expect(list.getByText("Dailymotion", { exact: true })).toHaveCount(0);
    await expect(list.getByText("TikTok", { exact: true })).toHaveCount(0);
    await expect(list.getByText("YouTube", { exact: true })).toBeVisible();
  });

  test("keeps the static list when the proxy fails", async ({ page }) => {
    await page.route("**/api/services", async (route) => {
      await route.fulfill({ status: 502, body: "unreachable" });
    });

    await page.goto("/fr");
    const list = await openServices(page);

    await expect(list).toHaveAttribute("data-source", "static");
    await expect(list.getByRole("listitem")).toHaveCount(22);
    await expect(list.getByText("SoundCloud", { exact: true })).toBeVisible();
    await expect(list.getByText("Vimeo", { exact: true })).toBeVisible();
    await expect(list.getByText("Dailymotion", { exact: true })).toBeVisible();
    await expect(list.getByText("TikTok", { exact: true })).toBeVisible();
    await expect(list.getByText("Twitch", { exact: true })).toBeVisible();
    await expect(list.getByText("Bluesky", { exact: true })).toBeVisible();
    await expect(list.getByText("YouTube", { exact: true })).toBeVisible();

    const youtube = list.getByText("YouTube", { exact: true });
    await expect(youtube.locator("..")).toContainText("En pause");
    const tiktok = list.getByText("TikTok", { exact: true });
    await expect(tiktok.locator("..")).not.toContainText("En pause");
  });

  test("renders every supported platform and maps the API aliases", async ({
    page,
  }) => {
    await page.route("**/api/services", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          services: [
            "bilibili",
            "bsky",
            "dailymotion",
            "facebook",
            "instagram",
            "loom",
            "medal",
            "newgrounds",
            "ok",
            "pinterest",
            "reddit",
            "rutube",
            "snapchat",
            "soundcloud",
            "streamable",
            "tiktok",
            "tumblr",
            "twitch clips",
            "twitter",
            "vimeo",
            "vk",
            "youtube",
          ],
          source: "api",
          version: "11.8",
        }),
      });
    });

    await page.goto("/fr");
    const list = await openServices(page);

    await expect(list).toHaveAttribute("data-source", "api");
    await expect(list.getByRole("listitem")).toHaveCount(22);
    await expect(list.getByText("OK", { exact: true })).toBeVisible();
    await expect(list.getByText("Twitch", { exact: true })).toBeVisible();
    await expect(list.getByText("Bluesky", { exact: true })).toBeVisible();
    await expect(list.getByText("YouTube", { exact: true })).toBeVisible();
    await expect(list.getByText("TikTok", { exact: true })).toBeVisible();
    const tiktok = list.getByText("TikTok", { exact: true });
    await expect(tiktok.locator("..")).not.toContainText("En pause");
  });
});
