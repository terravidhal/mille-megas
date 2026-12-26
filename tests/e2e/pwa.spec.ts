import { expect, test } from "@playwright/test";

test.describe("installable app", () => {
  test("serves a manifest with the share target", async ({ page }) => {
    const response = await page.request.get("/manifest.webmanifest");
    expect(response.ok()).toBe(true);

    const manifest = (await response.json()) as {
      name?: string;
      short_name?: string;
      scope?: string;
      display?: string;
      icons?: { sizes?: string; purpose?: string }[];
      share_target?: {
        action?: string;
        method?: string;
        params?: { url?: string };
      };
    };

    expect(manifest.name).toContain("Mille Mégas");
    expect(manifest.short_name).toBe("Mille Mégas");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.share_target).toMatchObject({
      action: "/",
      method: "GET",
      params: { url: "u" },
    });
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: "192x192", purpose: "any" }),
        expect.objectContaining({ sizes: "512x512", purpose: "any" }),
        expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
      ]),
    );
  });

  test("links the manifest and the app icon", async ({ page }) => {
    await page.goto("/fr");

    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      "href",
      /manifest\.webmanifest/,
    );
    await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute(
      "href",
      /mm-favicon-v3n/,
    );
  });

  test("serves a generated service worker", async ({ page }) => {
    const response = await page.request.get("/sw.js");
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("javascript");
    expect(response.headers()["cache-control"]).toContain("no-cache");

    const body = await response.text();
    expect(body).toContain("SW_UPDATE_AVAILABLE");
    expect(body).toContain("SW_SKIP_WAITING");
    expect(body).toContain("/_next/static/");
    expect(body).toContain("/manifest.webmanifest");
  });

  test("registers a service worker on the site scope", async ({ page }) => {
    await page.goto("/fr");

    const scope = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      return registration.scope;
    });

    expect(scope).toBe(`${new URL(page.url()).origin}/`);
  });

  test("serves the cached shell when a page is unavailable offline", async ({
    page,
    context,
  }) => {
    await page.goto("/fr");
    await expect(
      page.getByLabel("Lien de la vidéo ou du son"),
    ).toBeVisible();

    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise<void>((resolve) => {
          navigator.serviceWorker.addEventListener("controllerchange", () => {
            resolve();
          }, { once: true });
        });
      }
    });

    // Warm the controlled caches with the home shell and its static files.
    await page.goto("/fr");
    await expect(
      page.getByLabel("Lien de la vidéo ou du son"),
    ).toBeVisible();

    await context.setOffline(true);
    try {
      await page.goto("/fr/page-pas-encore-en-cache");
      await expect(
        page.getByLabel("Lien de la vidéo ou du son"),
      ).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  });

  test("hands a shared link to the home page through `u`", async ({
    page,
  }) => {
    await page.route("**/api/media", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "tunnel",
          url: "https://millemorales-api.terravidhal.me/tunnel?id=share",
          filename: "Shared.mp4",
        }),
      });
    });

    await page.goto(`/?u=${encodeURIComponent("https://vimeo.com/123456789")}`);

    await expect(page).toHaveURL(/\/fr(\?|$)/);
    await expect(
      page.getByLabel("Lien de la vidéo ou du son"),
    ).toHaveValue("https://vimeo.com/123456789");
  });
});
