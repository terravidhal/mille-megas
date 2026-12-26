import { expect, test, type Page, type Route } from "@playwright/test";

const API = "https://millemorales-api.terravidhal.me";
// Cloudflare's public "always passes" test sitekey. It is safe to keep in tests.
const TEST_SITEKEY = "1x00000000000000000000AA";
const VIDEO_URL = "https://vimeo.com/123456789";

interface HttpAnswer {
  httpStatus: number;
  body: unknown;
}

function isHttpAnswer(value: unknown): value is HttpAnswer {
  return (
    typeof value === "object" &&
    value !== null &&
    "httpStatus" in value
  );
}

async function fulfill(route: Route, answer: unknown): Promise<void> {
  const origin = route.request().headers()["origin"] ?? "*";

  if (isHttpAnswer(answer)) {
    await route.fulfill({
      status: answer.httpStatus,
      contentType: "application/json",
      headers: { "access-control-allow-origin": origin },
      body: JSON.stringify(answer.body),
    });
    return;
  }

  await route.fulfill({
    status: 200,
    contentType: "application/json",
    headers: { "access-control-allow-origin": origin },
    body: JSON.stringify(answer),
  });
}

async function stubTurnstile(page: Page): Promise<void> {
  await page.route("https://challenges.cloudflare.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: `
        window.__mmTurnstileCount = 0;
        window.turnstile = {
          render: function (container, options) {
            var count = (window.__mmTurnstileCount += 1);
            window.setTimeout(function () {
              options.callback("TEST-TURNSTILE-TOKEN-" + count);
            }, 0);
            return "test-widget-" + count;
          },
          remove: function () {},
          reset: function () {},
          execute: function () {}
        };
      `,
    });
  });
}

interface ApiState {
  info: number;
  sessions: string[];
  media: Array<string | undefined>;
}

interface ApiOptions {
  sitekey?: string | null;
  session?: (index: number) => unknown;
  media?: (index: number) => unknown;
}

async function mockApi(page: Page, options: ApiOptions = {}): Promise<ApiState> {
  const state: ApiState = { info: 0, sessions: [], media: [] };

  await page.route("**/api/media", async (route) => {
    const request = route.request();

    if (request.method() !== "POST") {
      await route.fulfill({ status: 404, body: "not mocked" });
      return;
    }

    state.media.push(request.headers()["authorization"]);
    const answer = options.media?.(state.media.length) ?? {
      status: "tunnel",
      url: `${API}/tunnel?id=1`,
      filename: "Test video.mp4",
    };
    await fulfill(route, answer);
  });

  await page.route(`${API}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (request.method() === "OPTIONS") {
      const requestedHeaders =
        request.headers()["access-control-request-headers"] ?? "*";
      await route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin":
            request.headers()["origin"] ?? "http://localhost:3100",
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": requestedHeaders,
        },
      });
      return;
    }

    if (request.method() === "GET" && url.pathname === "/") {
      state.info += 1;
      const cobalt: Record<string, unknown> = {
        version: "11.8",
        services: ["YouTube"],
      };
      if (options.sitekey !== null) {
        cobalt.turnstileSitekey = options.sitekey ?? TEST_SITEKEY;
      }
      await fulfill(route, { cobalt, git: { commit: "b560379" } });
      return;
    }

    if (request.method() === "POST" && url.pathname === "/session") {
      state.sessions.push(request.headers()["cf-turnstile-response"] ?? "");
      const answer = options.session?.(state.sessions.length) ?? {
        token: `jwt-${state.sessions.length}`,
        exp: 120,
      };
      await fulfill(route, answer);
      return;
    }

    await route.fulfill({ status: 404, body: "not mocked" });
  });

  return state;
}

async function submit(page: Page) {
  await page.getByLabel("Lien de la vidéo ou du son").fill(VIDEO_URL);
  await page.getByRole("button", { name: "Récupérer le fichier" }).click();
}

test.describe("Turnstile protection", () => {
  test("limits the content security policy to the API and Turnstile", async ({
    page,
  }) => {
    const response = await page.goto("/fr");
    const csp = response?.headers()["content-security-policy"] ?? "";

    expect(csp).toContain("challenges.cloudflare.com");
    expect(csp).toContain("frame-src https://challenges.cloudflare.com");
    expect(csp).toContain(API);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  test("obtains a session token then fetches with the bearer token", async ({
    page,
  }) => {
    await stubTurnstile(page);
    const state = await mockApi(page);

    await page.goto("/fr");
    await submit(page);

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    expect(state.info).toBe(1);
    expect(state.sessions).toEqual(["TEST-TURNSTILE-TOKEN-1"]);
    expect(state.media).toEqual(["Bearer jwt-1"]);
  });

  test("renews the session when the API rejects the JWT", async ({ page }) => {
    await stubTurnstile(page);
    const state = await mockApi(page, {
      media: (index) =>
        index === 1
          ? {
              status: "error",
              error: { code: "error.api.auth.jwt.invalid" },
            }
          : {
              status: "tunnel",
              url: `${API}/tunnel?id=2`,
              filename: "Renewed.mp4",
            },
    });

    await page.goto("/fr");
    await submit(page);

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    expect(state.sessions).toEqual([
      "TEST-TURNSTILE-TOKEN-1",
      "TEST-TURNSTILE-TOKEN-2",
    ]);
    expect(state.media).toEqual(["Bearer jwt-1", "Bearer jwt-2"]);
    expect(state.info).toBe(2);
  });

  test("shows a clear French message for a refused challenge", async ({
    page,
  }) => {
    await stubTurnstile(page);
    const state = await mockApi(page, {
      session: () => ({
        httpStatus: 400,
        body: {
          status: "error",
          error: { code: "error.api.auth.turnstile.invalid" },
        },
      }),
    });

    await page.goto("/fr");
    await submit(page);

    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Vérification anti-robot" }),
    ).toBeVisible();
    expect(state.sessions).toHaveLength(1);
    expect(state.media).toHaveLength(0);
  });

  test("shows a clear English message for a refused challenge", async ({
    page,
  }) => {
    await stubTurnstile(page);
    await mockApi(page, {
      session: () => ({
        httpStatus: 400,
        body: {
          status: "error",
          error: { code: "error.api.auth.turnstile.invalid" },
        },
      }),
    });

    await page.goto("/en");
    await page
      .getByLabel("Video or audio link")
      .fill(VIDEO_URL);
    await page.getByRole("button", { name: "Fetch the file" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "Anti-bot check" }),
    ).toBeVisible();
  });

  test("skips the session when the API exposes no sitekey", async ({ page }) => {
    await stubTurnstile(page);
    const state = await mockApi(page, { sitekey: null });

    await page.goto("/fr");
    await submit(page);

    await expect(
      page.getByRole("heading", { name: "Votre fichier est prêt" }),
    ).toBeVisible();

    expect(state.sessions).toHaveLength(0);
    expect(state.media).toEqual([undefined]);
  });
});
