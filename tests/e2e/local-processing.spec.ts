import { expect, test, type Page } from "@playwright/test";

const VIDEO_URL = "https://vimeo.com/123456789";

async function installFakeWorker(page: Page) {
  await page.addInitScript(() => {
    const globals = window as unknown as {
      __ffmpegDelay?: number;
      Worker: unknown;
    };

    class FakeWorker {
      private listeners = new Map<string, Set<(event: MessageEvent) => void>>();
      private timers: ReturnType<typeof setTimeout>[] = [];
      constructor(public url: string) {}

      addEventListener(type: string, listener: (event: MessageEvent) => void) {
        const set = this.listeners.get(type) ?? new Set();
        set.add(listener);
        this.listeners.set(type, set);
      }

      removeEventListener(type: string, listener: (event: MessageEvent) => void) {
        this.listeners.get(type)?.delete(listener);
      }

      private emit(data: unknown) {
        for (const listener of this.listeners.get("message") ?? []) {
          listener({ data } as MessageEvent);
        }
      }

      postMessage(message: { type?: string; id: string }) {
        if (message.type !== "job") return;
        const delay = globals.__ffmpegDelay ?? 30;
        const timers = this.timers;
        const emit = this.emit.bind(this);

        timers.push(
          setTimeout(
            () =>
              emit({
                type: "progress",
                id: message.id,
                stage: "engine",
                ratio: 0.5,
              }),
            Math.round(delay / 3),
          ),
          setTimeout(
            () =>
              emit({
                type: "progress",
                id: message.id,
                stage: "process",
                ratio: 0.6,
              }),
            Math.round((delay * 2) / 3),
          ),
          setTimeout(
            () =>
              emit({
                type: "done",
                id: message.id,
                bytes: new Uint8Array([1, 2, 3, 4]).buffer,
              }),
            delay,
          ),
        );
      }

      terminate() {
        for (const timer of this.timers) clearTimeout(timer);
        this.timers = [];
        this.listeners.clear();
      }
    }

    globals.Worker = FakeWorker;
  });
}

async function seedSettings(page: Page, localProcessing: string) {
  await page.addInitScript((mode) => {
    localStorage.setItem(
      "mille-morales.settings",
      JSON.stringify({ version: 5, processing: { localProcessing: mode } }),
    );
  }, localProcessing);
}

test.describe("local processing settings", () => {
  test("persists the forced mode across reloads", async ({ page }) => {
    await page.goto("/fr/reglages");
    await page
      .getByRole("button", { name: "Traitement local", exact: true })
      .click();

    await expect(
      page.getByRole("heading", { name: "Traitement local", level: 2 }),
    ).toBeVisible();

    await page.getByRole("radio", { name: "Toujours" }).click();
    await page.reload();
    await page
      .getByRole("button", { name: "Traitement local", exact: true })
      .click();

    await expect(
      page.getByRole("radio", { name: "Toujours" }),
    ).toHaveAttribute("aria-checked", "true");
  });
});

test.describe("local processing on the home page", () => {
  test("assembles a local response in the browser", async ({ page }) => {
    await installFakeWorker(page);
    await seedSettings(page, "preferred");

    const bodies: Array<Record<string, unknown>> = [];
    page.on("request", (request) => {
      if (request.url().endsWith("/api/media")) {
        const body = request.postDataJSON();
        if (body) bodies.push(body as Record<string, unknown>);
      }
    });

    await page.route("**/api/media", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "local-processing",
          type: "merge",
          service: "vimeo",
          tunnel: [
            "https://tunnels.example/video.mp4",
            "https://tunnels.example/audio.m4a",
          ],
          output: {
            type: "video/mp4",
            filename: "Assemblé localement.mp4",
          },
          audio: { copy: true, format: "mp4" },
        }),
      });
    });
    await page.route("https://tunnels.example/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: route.request().url().endsWith(".m4a")
          ? "audio/mp4"
          : "video/mp4",
        body: "fake-media-bytes",
      });
    });

    await page.goto("/fr");
    await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
    await page.getByRole("button", { name: "Récupérer le fichier" }).click();

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();
    await expect(page.getByText("Assemblé localement.mp4")).toBeVisible();
    await expect(
      page.getByText(
        "Ce fichier a été assemblé dans votre navigateur. Rien n'a été envoyé à un serveur.",
      ),
    ).toBeVisible();

    const download = page.getByRole("link", { name: "Télécharger le fichier" });
    await expect(download).toHaveAttribute("download", "Assemblé localement.mp4");
    await expect(download).toHaveAttribute("href", /^blob:/);

    expect(bodies.at(-1)?.localProcessing).toBe("preferred");

    await page.getByRole("button", { name: "File de traitement" }).click();
    const panel = page.getByRole("dialog", { name: "File de traitement" });
    await expect(panel.getByText("Assemblé localement.mp4")).toBeVisible();
    await expect(panel.getByText("Terminé", { exact: true })).toBeVisible();
  });
});

test.describe("remux page", () => {
  test("remuxes a dropped file locally and offers a download", async ({
    page,
  }) => {
    await installFakeWorker(page);
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));

    await page.goto("/fr/reparer");
    await page.getByTestId("repair-input").setInputFiles({
      name: "clip.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.from("fake-video"),
    });

    await expect(page.getByText("clip.mp4")).toBeVisible();
    await page.getByLabel("Format de sortie").selectOption("mkv");
    await page.getByRole("button", { name: "Réparer", exact: true }).click();

    const download = page.getByRole("link", { name: "Télécharger" });
    await expect(download).toBeVisible();
    await expect(download).toHaveAttribute("download", "clip.mkv");
    await expect(download).toHaveAttribute("href", /^blob:/);
    await expect(page.getByText("Terminé", { exact: true })).toBeVisible();

    expect(
      requests.some(
        (url) => url.includes("/api/media") || url.includes("/tunnel"),
      ),
    ).toBe(false);
  });

  test("cancels a running remux", async ({ page }) => {
    await installFakeWorker(page);
    await page.goto("/fr/reparer");
    await page.evaluate(() => {
      (window as unknown as { __ffmpegDelay: number }).__ffmpegDelay = 2000;
    });
    await page.getByTestId("repair-input").setInputFiles({
      name: "long.mp3",
      mimeType: "audio/mpeg",
      buffer: Buffer.from("fake-audio"),
    });

    await page.getByRole("button", { name: "Réparer", exact: true }).click();
    await page.getByRole("button", { name: "Annuler" }).click();

    await expect(page.getByText("Annulé", { exact: true })).toBeVisible();
  });
});
