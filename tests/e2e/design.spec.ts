import { expect, test } from "@playwright/test";

test.describe("design system", () => {
  test("shows the dark showcase and every primitive", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/fr/design");

    await expect(
      page.getByRole("heading", { level: 1, name: "Système de design" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    const background = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    expect(background).toBe("rgb(10, 10, 11)");

    const robots = page.locator('meta[name="robots"]');
    await expect(robots).toHaveAttribute("content", /noindex/);
    await expect(robots).toHaveAttribute("content", /nofollow/);

    await page.getByRole("tab", { name: "Audio" }).click();
    await expect(
      page.getByText("Seulement la piste audio, au format choisi."),
    ).toBeVisible();

    const toggle = page.getByRole("switch", {
      name: "Réduire les animations",
    });
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");

    await page.getByRole("button", { name: "25%" }).click();
    await expect(page.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "25",
    );

    await page.getByRole("button", { name: "Survole-moi" }).hover();
    await expect(page.getByRole("tooltip")).toHaveText("Une infobulle PrequelUI");

    await page.getByRole("button", { name: "Ouvrir le dialogue" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Remplacer le fichier ?" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Confirmer" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(
      page.getByRole("menuitem", { name: "Copier le lien" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);

    await page.getByRole("button", { name: "Afficher un succès" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Réglages enregistrés" }),
    ).toBeVisible();
  });

  test("shows the flat light showcase with a white background", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "mille-morales.settings",
        JSON.stringify({ version: 6, theme: "light" }),
      );
    });
    await page.goto("/fr/design");

    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    const background = await page.evaluate(
      () => getComputedStyle(document.body).backgroundColor,
    );
    expect(background).toBe("rgb(255, 255, 255)");

    const foreground = await page.evaluate(
      () => getComputedStyle(document.body).color,
    );
    expect(foreground).toBe("rgb(23, 23, 26)");
  });
});
