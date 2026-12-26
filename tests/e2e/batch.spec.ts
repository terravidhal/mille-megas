import { expect, test, type Page } from "@playwright/test";

const API = "https://millemorales-api.terravidhal.me";
type Body = { url: string; videoQuality?: string; alwaysProxy?: boolean };

async function mock(page: Page, size: (body: Body) => number) {
  const calls: Body[] = [];
  const frames: string[] = [];
  await page.route(`${API}/**`, async (route) => {
    frames.push(route.request().url());
    await route.fulfill({
      status: 200,
      headers: { "Content-Disposition": 'attachment; filename="a.mp4"' },
      body: "x",
    });
  });
  await page.route("**/api/media", async (route) => {
    const body = route.request().postDataJSON() as Body;
    calls.push(body);
    const id = body.url.split("/").pop();
    await route.fulfill({
      json: {
        status: "tunnel",
        url: `${API}/tunnel?id=${id}-${body.videoQuality}`,
        filename: `Film ${id}.mp4`.replace("Film", id === "1" ? "Un titre de fichier vraiment très long pour un petit écran" : "Film"),
        size: size(body),
        sizeEstimated: true,
      },
    });
  });
  return { calls, frames };
}

test("shows the size, then a lighter version when there is one", async ({ page }) => {
  await mock(page, (body) => (body.videoQuality === "360" ? 5_000_000 : 23_600_000));
  await page.goto("/fr");
  await page.getByLabel("Lien de la vidéo ou du son").fill("https://vimeo.com/1");
  await page.getByRole("button", { name: "Récupérer le fichier" }).click();
  await expect(page.getByTestId("file-size")).toHaveText(/environ 23,6\sMo/);
  await page.getByRole("button", { name: "Chercher une version plus légère" }).click();
  await expect(page.getByRole("link", { name: /Version légère \(5\sMo\)/ })).toHaveAttribute(
    "href",
    `${API}/tunnel?id=1-360`,
  );
});

test("says so when no lighter version exists", async ({ page }) => {
  await mock(page, () => 23_600_000);
  await page.goto("/en");
  await page.getByLabel("Video or audio link").fill("https://vimeo.com/1");
  await page.getByRole("button", { name: "Fetch the file" }).click();
  await page.getByRole("button", { name: "Look for a lighter version" }).click();
  await expect(page.getByText("This video has no lighter version.")).toBeVisible();
});

test("asks for a new address when the first one is too old", async ({ page }) => {
  await page.clock.install();
  const { calls } = await mock(page, () => 23_600_000);
  await page.goto("/fr");
  await page.getByLabel("Lien de la vidéo ou du son").fill("https://vimeo.com/1");
  await page.getByRole("button", { name: "Récupérer le fichier" }).click();
  const link = page.getByRole("link", { name: "Télécharger le fichier" });
  await expect(link).toBeVisible();
  await page.clock.fastForward(80_000);
  await link.click();
  await expect.poll(() => calls.length).toBe(2);
});

test("fetches several pasted links and saves them all", async ({ page }) => {
  const { calls, frames } = await mock(page, () => 2_000_000);
  await page.goto("/fr");
  await page.getByRole("button", { name: "Plusieurs liens" }).click();
  await page
    .getByLabel("Liens à récupérer")
    .fill("https://vimeo.com/1\nhttps://vimeo.com/2\nhttps://www.youtube.com/watch?v=abcdefghijk");
  await page.getByRole("button", { name: "Récupérer les fichiers" }).click();
  await expect(page.getByText("3 sur 3 traités")).toBeVisible();
  await expect(page.getByText("YouTube est en pause")).toBeVisible();
  await expect(page.getByText("Film 2.mp4")).toBeVisible();
  expect(calls.every((body) => body.alwaysProxy === true)).toBe(true);
  expect(calls).toHaveLength(2);

  await page.getByRole("button", { name: "Tout télécharger" }).click();
  await expect
    .poll(() => new Set(frames).size, { timeout: 8000 })
    .toBe(2);
  const width = await page.evaluate(
    () => document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(width).toBeLessThanOrEqual(0);
});

test("a paste with several links starts the list from the single field", async ({ page }) => {
  await mock(page, () => 2_000_000);
  await page.goto("/fr");
  const field = page.getByLabel("Lien de la vidéo ou du son");
  await expect(async () => {
    await field.evaluate((node) => {
      const data = new DataTransfer();
      data.setData("text", "https://vimeo.com/1\nhttps://vimeo.com/2");
      node.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
      );
    });
    await expect(page.getByText("Vos fichiers")).toBeVisible({ timeout: 1000 });
  }).toPass();
});
