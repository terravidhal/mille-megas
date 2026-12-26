import { expect, test, type Page, type Route } from "@playwright/test";

const API = "https://millemorales-api.terravidhal.me";
const VIDEO_URL = "https://vimeo.com/123456789";
const SOUNDCLOUD_URL = "https://soundcloud.com/test-artist/test-track";

type JsonObject = Record<string, unknown>;

interface ApiCall {
  body: JsonObject;
  count: number;
}

async function mockApi(
  page: Page,
  handler: (route: Route, body: JsonObject) => Promise<void>,
): Promise<ApiCall> {
  const call: ApiCall = { body: {}, count: 0 };

  await page.route(`${API}/**`, async (route) => {
    await route.fulfill({ status: 404, body: "not mocked" });
  });

  await page.route("**/api/media", async (route) => {
    const request = route.request();

    if (request.method() !== "POST") {
      await route.fulfill({ status: 404, body: "not mocked" });
      return;
    }

    call.count += 1;
    call.body = request.postDataJSON() as JsonObject;
    await handler(route, call.body);
  });

  return call;
}

async function fulfillJson(route: Route, payload: unknown) {
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(payload),
  });
}

test.describe("fetch tool", () => {
  test("fetches a video link and shows the download", async ({ page }) => {
    const call = await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "tunnel",
        url: `${API}/tunnel?id=video`,
        filename: "Test video.mp4",
      });
    });

    const hosts = new Set<string>();
    page.on("request", (request) => {
      const host = new URL(request.url()).hostname;
      if (!request.url().startsWith(API)) hosts.add(host);
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    const download = page.getByRole("link", {
      name: "Télécharger le fichier",
    });
    await expect(download).toHaveAttribute("href", `${API}/tunnel?id=video`);
    await expect(download).toHaveAttribute("download", "Test video.mp4");

    expect(call.count).toBe(1);
    expect(call.body).toEqual({
      url: VIDEO_URL,
      downloadMode: "auto",
      videoQuality: "1080",
      filenameStyle: "basic",
      disableMetadata: false,
      localProcessing: "disabled",
    });

    expect([...hosts].sort()).toEqual(["localhost"]);
  });

  test("fetches audio only with the selected format and bitrate", async ({
    page,
  }) => {    const call = await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "redirect",
        url: "https://cdn.example/track.ogg",
        filename: "Test track.ogg",
      });
    });

    await page.goto("/fr/reglages");
    await page.getByRole("button", { name: "Audio" }).click();
    await page
      .getByRole("radiogroup", { name: "Format préféré" })
      .getByRole("radio", { name: "OGG" })
      .click();
    await page
      .getByRole("radiogroup", { name: "Débit préféré" })
      .getByRole("radio", { name: "320 kbps" })
      .click();

    await page.goto("/fr");
    await page.getByRole("radio", { name: /Audio/ }).check({ force: true });
    await page.getByLabel("Lien de la vidéo ou du son").fill(SOUNDCLOUD_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Télécharger le fichier" }),
    ).toHaveAttribute("href", "https://cdn.example/track.ogg");

    expect(call.body).toEqual({
      url: SOUNDCLOUD_URL,
      downloadMode: "audio",
      audioFormat: "ogg",
      audioBitrate: "320",
      filenameStyle: "basic",
      disableMetadata: false,
      localProcessing: "disabled",
    });
    await expect(
      page.getByText("Ce fichier est servi directement par le service d'origine."),
    ).toBeVisible();
  });

  test("fetches a muted video with the chosen quality", async ({ page }) => {
    const call = await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "tunnel",
        url: `${API}/tunnel?id=muted`,
        filename: "Muted.mp4",
      });
    });

    await page.goto("/fr");
    await page.getByRole("radio", { name: /Muet/ }).check({ force: true });
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
    expect(call.body).toEqual({
      url: VIDEO_URL,
      downloadMode: "mute",
      videoQuality: "1080",
      filenameStyle: "basic",
      disableMetadata: false,
      localProcessing: "disabled",
    });
  });

  test("shows a clear state on the primary button", async ({ page }) => {
    await mockApi(page, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await fulfillJson(route, {
        status: "tunnel",
        url: `${API}/tunnel?id=state`,
        filename: "State.mp4",
      });
    });

    await page.goto("/fr");
    const state = page.getByTestId("fetch-state");
    await expect(state).toHaveAttribute("data-state", "idle");
    await expect(state).toHaveText("Prêt");

    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(state).toHaveAttribute("data-state", "loading");
    await expect(state).toHaveText("En cours");
    await expect(
      page.getByRole("button", { name: "Récupération…" }),
    ).toBeDisabled();

    await expect(state).toHaveAttribute("data-state", "success");
    await expect(state).toHaveText("Terminé");
    await expect(
      page.getByRole("button", { name: "Fichier prêt" }),
    ).toBeDisabled();
  });

  test("clears the field and its actions", async ({ page }) => {
    await mockApi(page, async () => {
      throw new Error("the API must not be called when clearing");
    });

    await page.goto("/fr");
    const input = page.getByLabel("Lien de la vidéo ou du son");
    await input.fill(VIDEO_URL);

    const clear = page.getByRole("button", { name: "Effacer le lien" });
    await expect(clear).toBeVisible();
    await clear.click();

    await expect(input).toHaveValue("");
    await expect(clear).toHaveCount(0);
  });

  test("pastes from the clipboard and starts the fetch", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          readText: async () => "https://vimeo.com/123456789",
        },
      });
    });

    const call = await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "tunnel",
        url: `${API}/tunnel?id=paste`,
        filename: "Pasted.mp4",
      });
    });

    await page.goto("/fr");
    await page.getByRole("button", { name: "Coller", exact: true }).click();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
    expect(call.count).toBe(1);
    expect(call.body.url).toBe(VIDEO_URL);
  });

  test("pre-fills and starts from the ?u= share parameter", async ({
    page,
  }) => {
    const call = await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "tunnel",
        url: `${API}/tunnel?id=share`,
        filename: "Shared.mp4",
      });
    });

    await page.goto(`/fr?u=${encodeURIComponent(VIDEO_URL)}`);

    await expect(
      page.getByLabel("Lien de la vidéo ou du son"),
    ).toHaveValue(VIDEO_URL);
    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
    expect(call.count).toBe(1);
  });

  test("pre-fills and starts from the #<url> fragment", async ({ page }) => {
    const call = await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "tunnel",
        url: `${API}/tunnel?id=fragment`,
        filename: "Fragment.mp4",
      });
    });

    await page.goto(`/fr#${VIDEO_URL}`);

    await expect(
      page.getByLabel("Lien de la vidéo ou du son"),
    ).toHaveValue(VIDEO_URL);
    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
    expect(call.count).toBe(1);
  });

  test("shows a clear loading state while the API answers", async ({
    page,
  }) => {
    await mockApi(page, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      await fulfillJson(route, {
        status: "tunnel",
        url: `${API}/tunnel?id=slow`,
        filename: "Slow.mp4",
      });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByTestId("loading-state"),
    ).toContainText("On prépare votre fichier");
    await expect(
      page.getByRole("button", { name: "Récupération…" }),
    ).toBeDisabled();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
  });

  test("shows a picker grid when the link has several media", async ({
    page,
  }) => {
    const call = await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "picker",
        picker: [
          {
            type: "photo",
            url: "https://cdn.example/first.jpg",
            thumbUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
          },
          {
            type: "video",
            url: "https://cdn.example/second.mp4",
          },
        ],
        audio: "https://cdn.example/track.mp3",
        audioFilename: "track.mp3",
      });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Plusieurs médias dans ce lien" }),
    ).toBeVisible();
    expect(call.count).toBe(1);

    const first = page.getByRole("link", { name: "Enregistrer le média 1" });
    await expect(first).toHaveAttribute("href", "https://cdn.example/first.jpg");
    await expect(first).toHaveAttribute("download", "first.jpg");

    const second = page.getByRole("link", { name: "Enregistrer le média 2" });
    await expect(second).toHaveAttribute(
      "href",
      "https://cdn.example/second.mp4",
    );
    await expect(second).toHaveAttribute("download", "second.mp4");

    const audio = page.getByRole("link", { name: "Télécharger le son" });
    await expect(audio).toHaveAttribute("href", "https://cdn.example/track.mp3");
    await expect(audio).toHaveAttribute("download", "track.mp3");

    await page.getByRole("button", { name: "J'ai terminé" }).click();
    await expect(
      page.getByRole("heading", { name: "Plusieurs médias dans ce lien" }),
    ).toHaveCount(0);
    await expect(
      page.getByLabel("Lien de la vidéo ou du son"),
    ).toHaveValue("");
  });

  test("offers the picker audio without a grid when there is only sound", async ({
    page,
  }) => {
    await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "picker",
        picker: [],
        audio: "https://cdn.example/only.mp3",
        audioFilename: "only.mp3",
      });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("link", { name: "Télécharger le son" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Enregistrer le média/ }),
    ).toHaveCount(0);
  });

  test("refuses local processing with a clear action", async ({ page }) => {
    await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "local-processing",
        type: "video",
        tunnel: ["https://cdn.example/part1.mp4"],
        output: { type: "video" },
      });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Ce lien demande un assemblage" }),
    ).toBeVisible();
    await expect(
      page.getByText(/Activez le traitement local dans les réglages/),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Ouvrir les réglages" }),
    ).toHaveAttribute("href", "/fr/reglages");

    await page.getByRole("button", { name: "Récupérer un autre lien" }).click();
    await expect(
      page.getByLabel("Lien de la vidéo ou du son"),
    ).toHaveValue("");
  });

  test("treats an empty picker as no media", async ({ page }) => {
    await mockApi(page, async (route) => {
      await fulfillJson(route, { status: "picker", picker: [] });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Aucun média trouvé" }),
    ).toBeVisible();
  });

  test("shows a dedicated message for a live stream", async ({ page }) => {
    await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "error",
        error: { code: "error.api.content.video.live" },
      });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "Diffusion en direct" }),
    ).toBeVisible();
    await expect(page.getByText(/Attendez la fin de la diffusion/)).toBeVisible();
  });

  test("explains when YouTube is disabled on the API", async ({ page }) => {
    await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "error",
        error: { code: "error.api.youtube.disabled_main_instance" },
      });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "YouTube est en pause" }),
    ).toBeVisible();
  });

  test("explains a service failure", async ({ page }) => {
    await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "error",
        error: { code: "error.api.fetch.fail" },
      });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Service momentanément indisponible" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Réessayer" }),
    ).toBeVisible();
  });

  test("explains when a service is closed by the API", async ({ page }) => {
    await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "error",
        error: {
          code: "error.api.service.disabled",
          context: { service: "dailymotion" },
        },
      });
    });

    await page.goto("/fr");
    await page
      .getByLabel("Lien de la vidéo ou du son")
      .fill("https://www.dailymotion.com/video/x8test");
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", {
        name: "Dailymotion est en pause",
      }),
    ).toBeVisible();
  });

  test("keeps YouTube closed during the beta", async ({ page }) => {
    const call = await mockApi(page, async () => {
      throw new Error("the API must not be called for YouTube");
    });

    await page.goto("/fr");
    await page
      .getByLabel("Lien de la vidéo ou du son")
      .fill("https://www.youtube.com/watch?v=test-video");
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "YouTube est en pause" }),
    ).toBeVisible();
    expect(call.count).toBe(0);
    await expect(
      page.getByRole("link", { name: "Voir l'état des plateformes" }),
    ).toHaveAttribute("href", "/fr/statut");

    await page
      .getByRole("button", { name: "Plateformes prises en charge" })
      .click();
    const list = page.getByTestId("service-list");
    const youtube = list.getByText("YouTube", { exact: true });
    await expect(youtube).toBeVisible();
    await expect(youtube.locator("..")).toContainText("En pause");
  });

  test("sends TikTok links to the API now that the service is open", async ({
    page,
  }) => {
    const url = "https://www.tiktok.com/@test/video/123";
    const call = await mockApi(page, async (route) => {
      await fulfillJson(route, {
        status: "tunnel",
        url: `${API}/tunnel?id=tiktok`,
        filename: "TikTok video.mp4",
      });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(url);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
    expect(call.count).toBe(1);
    expect(call.body.url).toBe(url);
  });

  test("rejects an invalid link", async ({ page }) => {
    const call = await mockApi(page, async () => {
      throw new Error("the API must not be called for an invalid link");
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill("not a link");
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Lien invalide" }),
    ).toBeVisible();
    expect(call.count).toBe(0);
  });

  test("switches between French and English", async ({ page }) => {
    await page.goto("/fr");
    await expect(
      page.getByRole("heading", { name: "Collez un lien, récupérez le fichier." }),
    ).toBeVisible();

    await page.getByRole("link", { name: "EN", exact: true }).click();

    await expect(page).toHaveURL(/\/en$/);
    await expect(
      page.getByRole("heading", { name: "Paste a link, get the file." }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.getByRole("link", { name: "FR", exact: true }).click();
    await expect(page).toHaveURL(/\/fr$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  });

  test("keeps the footer on real routes without anchors", async ({ page }) => {
    await page.goto("/fr");

    const footer = page.locator("footer");
    const links = footer.getByRole("link");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      const href = await links.nth(index).getAttribute("href");
      expect(href).toBeTruthy();
      expect(href?.startsWith("#")).toBe(false);
    }
  });
});
