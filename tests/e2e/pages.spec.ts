import { expect, test } from "@playwright/test";

const publicPages = [
  { slug: "a-propos", fr: "À propos", en: "About" },
  { slug: "journal", fr: "Journal des versions", en: "Changelog" },
  { slug: "faq", fr: "FAQ", en: "FAQ" },
  { slug: "communaute", fr: "Communauté et contact", en: "Community and contact" },
  { slug: "mentions-legales", fr: "Mentions légales", en: "Legal notices" },
  { slug: "confidentialite", fr: "Confidentialité", en: "Privacy" },
  { slug: "conditions", fr: "Conditions", en: "Terms" },
  { slug: "credits", fr: "Crédits", en: "Credits" },
];

const technicalPages = [
  { slug: "source", fr: "Code source", en: "Source code" },
  { slug: "statut", fr: "Statut des services", en: "Service status" },
];

test.describe("public pages", () => {
  for (const page of publicPages) {
    test(`shows the ${page.slug} page in French and English`, async ({
      page: browserPage,
    }) => {
      await browserPage.goto(`/fr/${page.slug}`);
      await expect(
        browserPage.getByRole("heading", { level: 1, name: page.fr }),
      ).toBeVisible();

      await browserPage.getByRole("link", { name: "EN", exact: true }).click();
      await expect(browserPage).toHaveURL(new RegExp(`/en/${page.slug}$`));
      await expect(
        browserPage.getByRole("heading", { level: 1, name: page.en }),
      ).toBeVisible();
      await expect(browserPage.locator("html")).toHaveAttribute("lang", "en");
    });
  }

  test("leads to every public page from the footer", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/fr");

    const footer = page.locator("footer");
    for (const item of [...publicPages, ...technicalPages]) {
      await footer
        .getByRole("link", { name: item.fr, exact: true })
        .click();
      await expect(page).toHaveURL(new RegExp(`/fr/${item.slug}$`));
      await expect(
        page.getByRole("heading", { level: 1, name: item.fr }),
      ).toBeVisible();
      await page.goto("/fr");
    }
  });

  test("redirects the old what's new address to the journal", async ({
    page,
  }) => {
    await page.goto("/fr/nouveautes");
    await expect(page).toHaveURL(/\/fr\/journal$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Journal des versions" }),
    ).toBeVisible();
  });

  test("gives an email contact and no imaginary network", async ({ page }) => {
    await page.goto("/fr/communaute");
    await expect(
      page.getByRole("link", { name: /Écrire à l'équipe/ }),
    ).toHaveAttribute("href", /^mailto:/);
    await expect(page.getByText("Pas de serveur de discussion")).toBeVisible();
    await expect(page.locator('a[href*="discord"]')).toHaveCount(0);
  });

  test("sets a canonical URL for each page", async ({ page }) => {
    await page.goto("/fr/confidentialite");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://millemegas.terravidhal.me/fr/confidentialite",
    );

    await page.goto("/en/credits");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://millemegas.terravidhal.me/en/credits",
    );
  });
});

test.describe("technical pages", () => {
  for (const page of technicalPages) {
    test(`keeps ${page.slug} out of search engines`, async ({
      page: browserPage,
    }) => {
      await browserPage.goto(`/fr/${page.slug}`);
      await expect(
        browserPage.getByRole("heading", { level: 1, name: page.fr }),
      ).toBeVisible();

      const robots = browserPage.locator('meta[name="robots"]');
      await expect(robots).toHaveAttribute("content", /noindex/);
      await expect(robots).toHaveAttribute("content", /nofollow/);
    });
  }

  test("does not add a noindex meta to public pages", async ({ page }) => {
    await page.goto("/fr/a-propos");
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });
});

test.describe("not found", () => {
  test("shows a themed 404 with a way home", async ({ page }) => {
    const response = await page.goto("/fr/cette-page-nexiste-pas");
    expect(response?.status()).toBe(404);

    await expect(
      page.getByRole("heading", { level: 1, name: "Page introuvable" }),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );

    await page.getByRole("link", { name: "Revenir à l'accueil" }).click();
    await expect(page).toHaveURL(/\/fr$/);
  });

  test("falls back to French for an unknown top-level path", async ({
    page,
  }) => {
    const response = await page.goto("/cette-page-nexiste-pas");
    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(
      page.getByRole("heading", { level: 1, name: "Page introuvable" }),
    ).toBeVisible();
  });

  test("shows the English 404", async ({ page }) => {
    const response = await page.goto("/en/does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();
  });
});

test.describe("search engine files", () => {
  test("serves a sitemap without technical pages", async ({ page }) => {
    const response = await page.request.get("/sitemap.xml");
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toContain("/fr/credits");
    expect(body).toContain("/en/a-propos");
    expect(body).toContain("/fr/journal");
    expect(body).toContain("/en/faq");
    expect(body).toContain("/fr/communaute");
    expect(body).toContain("/en/mentions-legales");
    expect(body).not.toContain("/fr/source");
    expect(body).not.toContain("/fr/statut");
    expect(body).not.toContain("/en/source");
    expect(body).not.toContain("/en/statut");
  });

  test("keeps robots out during the private beta", async ({ page }) => {
    const response = await page.request.get("/robots.txt");
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toContain("User-Agent: *");
    expect(body).toContain("Disallow: /");
  });

  test("keeps no anchor links in the footer", async ({ page }) => {
    await page.goto("/fr/conditions");

    const links = page.locator("footer").getByRole("link");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      const href = await links.nth(index).getAttribute("href");
      expect(href).toBeTruthy();
      expect(href?.startsWith("#")).toBe(false);
    }
  });
});
