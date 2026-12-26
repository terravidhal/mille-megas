import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/services/route";
import { BETA_SERVICES } from "@/lib/services";

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GET /api/services", () => {
  it("returns the open beta services reported by the API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          cobalt: {
            version: "11.8",
            services: ["soundcloud", "vimeo", "youtube", "tiktok"],
          },
        }),
      ),
    );

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      services: ["soundcloud", "tiktok", "vimeo"],
      source: "api",
      version: "11.8",
    });
  });

  it("maps the API service aliases to our canonical names", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          cobalt: {
            version: "11.8",
            services: ["ok", "twitch clips", "bsky", "youtube"],
          },
        }),
      ),
    );

    const response = await GET();

    await expect(response.json()).resolves.toMatchObject({
      services: ["bluesky", "okru", "twitch"],
      source: "api",
    });
  });

  it("falls back to the static list when the API is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      services: [...BETA_SERVICES],
      source: "static",
      version: null,
    });
  });

  it("falls back when the API answers with an error status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: "nope" }, 503)),
    );

    const response = await GET();

    await expect(response.json()).resolves.toMatchObject({
      services: [...BETA_SERVICES],
      source: "static",
    });
  });
});
