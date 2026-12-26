import { describe, expect, it, vi } from "vitest";

import {
  FixedWindowRateLimiter,
  clientIp,
  handleMediaProxy,
  isAllowedOrigin,
  parseMediaBody,
  type MediaProxyConfig,
} from "@/lib/api-proxy";

const config: MediaProxyConfig = {
  apiBaseUrl: "https://api.example",
  apiKey: "00000000-0000-4000-8000-000000000000",
  windowSeconds: 60,
  maxRequests: 20,
};

function postRequest(
  body: unknown,
  headers: Record<string, string> = {},
): Request {
  return new Request("http://localhost:3100/api/media", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("parseMediaBody", () => {
  it("accepts an allowed link and keeps only the known fields", () => {
    const result = parseMediaBody(
      JSON.stringify({
        url: "https://vimeo.com/288386543",
        downloadMode: "auto",
        videoQuality: "360",
        disableMetadata: true,
        unknownField: "dropped",
      }),
    );

    expect(result).toEqual({
      ok: true,
      body: {
        url: "https://vimeo.com/288386543",
        downloadMode: "auto",
        videoQuality: "360",
        disableMetadata: true,
        localProcessing: "disabled",
      },
    });
  });

  it("accepts the local processing modes the API documents", () => {
    for (const mode of ["preferred", "forced"] as const) {
      const result = parseMediaBody(
        JSON.stringify({
          url: "https://vimeo.com/288386543",
          localProcessing: mode,
        }),
      );

      expect(result).toEqual({
        ok: true,
        body: {
          url: "https://vimeo.com/288386543",
          localProcessing: mode,
        },
      });
    }
  });

  it("falls back to disabled for an unknown local processing mode", () => {
    const result = parseMediaBody(
      JSON.stringify({
        url: "https://vimeo.com/288386543",
        localProcessing: "sometimes",
      }),
    );

    expect(result).toEqual({
      ok: true,
      body: {
        url: "https://vimeo.com/288386543",
        localProcessing: "disabled",
      },
    });
  });

  it("rejects an empty link", () => {
    expect(parseMediaBody(JSON.stringify({ url: "" }))).toEqual({
      ok: false,
      status: 400,
      code: "error.api.link.missing",
    });
  });

  it("rejects an invalid link", () => {
    expect(parseMediaBody(JSON.stringify({ url: "not a link" }))).toEqual({
      ok: false,
      status: 400,
      code: "error.api.link.invalid",
    });
  });

  it("rejects the still-closed YouTube service with its name", () => {
    expect(
      parseMediaBody(
        JSON.stringify({
          url: "https://www.youtube.com/watch?v=test",
        }),
      ),
    ).toEqual({
      ok: false,
      status: 400,
      code: "error.api.service.disabled",
      context: { service: "youtube" },
    });
  });

  it("accepts TikTok links now that the service is open", () => {
    const result = parseMediaBody(
      JSON.stringify({
        url: "https://www.tiktok.com/@test/video/123",
        downloadMode: "auto",
      }),
    );

    expect(result).toEqual({
      ok: true,
      body: {
        url: "https://www.tiktok.com/@test/video/123",
        downloadMode: "auto",
        localProcessing: "disabled",
      },
    });
  });

  it("rejects an unsupported host", () => {
    expect(
      parseMediaBody(JSON.stringify({ url: "https://example.com/video" })),
    ).toEqual({
      ok: false,
      status: 400,
      code: "error.api.link.invalid",
    });
  });

  it("rejects malformed JSON", () => {
    expect(parseMediaBody("{")).toEqual({
      ok: false,
      status: 400,
      code: "error.api.invalid_body",
    });
  });

  it("rejects an oversized body", () => {
    expect(parseMediaBody("x".repeat(5000))).toEqual({
      ok: false,
      status: 413,
      code: "error.api.invalid_body",
    });
  });
});

describe("clientIp", () => {
  it("prefers x-real-ip", () => {
    const headers = new Headers({
      "x-real-ip": "198.51.100.9",
      "x-forwarded-for": "203.0.113.7, 10.0.0.1",
    });
    expect(clientIp(headers)).toBe("198.51.100.9");
  });

  it("reads the last forwarded address", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.7, 10.0.0.1",
    });
    expect(clientIp(headers)).toBe("10.0.0.1");
  });

  it("falls back to x-forwarded-for", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "198.51.100.9" }))).toBe(
      "198.51.100.9",
    );
  });

  it("returns null without an address", () => {
    expect(clientIp(new Headers())).toBeNull();
  });
});

describe("isAllowedOrigin", () => {
  it("accepts a missing origin", () => {
    expect(isAllowedOrigin(new Headers({ host: "site.example" }))).toBe(true);
  });

  it("accepts the request host", () => {
    const headers = new Headers({
      origin: "https://site.example",
      host: "site.example",
    });
    expect(isAllowedOrigin(headers)).toBe(true);
  });

  it("accepts the forwarded host", () => {
    const headers = new Headers({
      origin: "https://site.example",
      host: "web:3000",
      "x-forwarded-host": "site.example",
    });
    expect(isAllowedOrigin(headers)).toBe(true);
  });

  it("ignores a default port on the request host", () => {
    const headers = new Headers({
      origin: "https://site.example",
      host: "site.example:443",
    });
    expect(isAllowedOrigin(headers)).toBe(true);
  });

  it("rejects a foreign origin", () => {
    const headers = new Headers({
      origin: "https://evil.example",
      host: "site.example",
    });
    expect(isAllowedOrigin(headers)).toBe(false);
  });

  it("rejects a malformed origin", () => {
    const headers = new Headers({ origin: "not a url", host: "site.example" });
    expect(isAllowedOrigin(headers)).toBe(false);
  });
});

describe("FixedWindowRateLimiter", () => {
  it("allows up to the maximum then blocks until the window resets", () => {
    let clock = 1_000;
    const limiter = new FixedWindowRateLimiter(60_000, 2, () => clock);

    expect(limiter.hit("ip").allowed).toBe(true);
    expect(limiter.hit("ip").allowed).toBe(true);
    expect(limiter.hit("ip").allowed).toBe(false);

    clock += 60_000;
    expect(limiter.hit("ip").allowed).toBe(true);
  });

  it("keeps separate buckets per key", () => {
    const limiter = new FixedWindowRateLimiter(60_000, 1, () => 1_000);

    expect(limiter.hit("a").allowed).toBe(true);
    expect(limiter.hit("a").allowed).toBe(false);
    expect(limiter.hit("b").allowed).toBe(true);
  });
});

describe("handleMediaProxy", () => {
  function fetchAnswer(payload: unknown, status = 200) {
    return vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
    );
  }

  it("forwards an allowed request with the API key", async () => {
    const fetchImpl = fetchAnswer({
      status: "tunnel",
      url: "https://api.example/tunnel?id=1",
      filename: "video.mp4",
    });

    const response = await handleMediaProxy(
      postRequest(
        {
          url: "https://vimeo.com/288386543",
          downloadMode: "auto",
          videoQuality: "360",
        },
        { "x-forwarded-for": "203.0.113.7" },
      ),
      { config, fetchImpl },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "tunnel",
      url: "https://api.example/tunnel?id=1",
      filename: "video.mp4",
    });

    expect(fetchImpl).toHaveBeenCalledTimes(2); // the request, then the size

    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.example/");
    expect(init.method).toBe("POST");
    expect(init.headers.get("Authorization")).toBe(`Api-Key ${config.apiKey}`);
    expect(init.headers.get("X-Forwarded-For")).toBe("203.0.113.7");
    expect(JSON.parse(init.body as string)).toEqual({
      url: "https://vimeo.com/288386543",
      downloadMode: "auto",
      videoQuality: "360",
      localProcessing: "disabled",
    });
  });

  it("forwards a bearer token instead of the API key", async () => {
    const fetchImpl = fetchAnswer({ status: "redirect", url: "u", filename: "f" });

    await handleMediaProxy(
      postRequest(
        { url: "https://vimeo.com/288386543" },
        { authorization: "Bearer jwt-1" },
      ),
      { config, fetchImpl },
    );

    const [, init] = fetchImpl.mock.calls[0];
    expect(init.headers.get("Authorization")).toBe("Bearer jwt-1");
  });

  it("ignores a non-bearer authorization header", async () => {
    const fetchImpl = fetchAnswer({ status: "redirect", url: "u", filename: "f" });

    await handleMediaProxy(
      postRequest(
        { url: "https://vimeo.com/288386543" },
        { authorization: "Api-Key attacker" },
      ),
      { config, fetchImpl },
    );

    const [, init] = fetchImpl.mock.calls[0];
    expect(init.headers.get("Authorization")).toBe(`Api-Key ${config.apiKey}`);
  });

  it("blocks the closed YouTube service before calling the API", async () => {
    const fetchImpl = fetchAnswer({});

    const response = await handleMediaProxy(
      postRequest({ url: "https://www.youtube.com/watch?v=test" }),
      { config, fetchImpl },
    );

    expect(response.status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      status: "error",
      error: { code: "error.api.service.disabled" },
    });
  });

  it("rejects a foreign origin", async () => {
    const fetchImpl = fetchAnswer({});

    const response = await handleMediaProxy(
      postRequest(
        { url: "https://vimeo.com/288386543" },
        { origin: "https://evil.example", host: "site.example" },
      ),
      { config, fetchImpl },
    );

    expect(response.status).toBe(403);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("returns a rate-limit error", async () => {
    const fetchImpl = fetchAnswer({});
    const limiter = new FixedWindowRateLimiter(60_000, 0, () => 1_000);

    const response = await handleMediaProxy(
      postRequest({ url: "https://vimeo.com/288386543" }),
      { config, fetchImpl, limiter },
    );

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBeTruthy();
    expect(fetchImpl).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      status: "error",
      error: { code: "error.api.rate_exceeded" },
    });
  });

  it("relays an upstream error status", async () => {
    const fetchImpl = fetchAnswer(
      { status: "error", error: { code: "error.api.fetch.fail" } },
      400,
    );

    const response = await handleMediaProxy(
      postRequest({ url: "https://vimeo.com/288386543" }),
      { config, fetchImpl },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "error.api.fetch.fail" },
    });
  });

  it("reports an unreachable API", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    const response = await handleMediaProxy(
      postRequest({ url: "https://vimeo.com/288386543" }),
      { config, fetchImpl },
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "error.api.unreachable" },
    });
  });

  it("rejects an invalid body", async () => {
    const fetchImpl = fetchAnswer({});

    const response = await handleMediaProxy(postRequest("{"), {
      config,
      fetchImpl,
    });

    expect(response.status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("file size", () => {
  const config = {
    apiBaseUrl: "https://api.example",
    apiKey: "secret",
    windowSeconds: 60,
    maxRequests: 5,
  };
  const file = "https://api.example/tunnel?id=1";

  async function answer(
    upstream: Record<string, unknown>,
    fileResponse: () => Promise<Response>,
  ) {
    const calls: { url: string; headers: Headers }[] = [];
    const response = await handleMediaProxy(
      new Request("https://site.example/api/media", {
        method: "POST",
        headers: { "x-real-ip": "203.0.113.9" },
        body: JSON.stringify({ url: "https://vimeo.com/1" }),
      }),
      {
        config,
        limiter: new FixedWindowRateLimiter(60_000, 5),
        fetchImpl: (async (url: string, init?: RequestInit) => {
          calls.push({ url: String(url), headers: new Headers(init?.headers) });
          return calls.length === 1
            ? Response.json(upstream)
            : await fileResponse();
        }) as typeof fetch,
      },
    );
    return { body: await response.json(), calls };
  }

  it("adds an exact size and never sends the API key to the file", async () => {
    const { body, calls } = await answer(
      { status: "tunnel", url: file, filename: "a.mp4" },
      async () => new Response("x", { headers: { "Content-Length": "1552169" } }),
    );
    expect(body).toMatchObject({ size: 1552169, sizeEstimated: false });
    expect(calls[1].url).toBe(file);
    expect(calls[1].headers.has("authorization")).toBe(false);
    expect(calls[1].headers.get("x-real-ip")).toBe("203.0.113.9");
  });

  it("marks an estimated size", async () => {
    const { body } = await answer(
      { status: "tunnel", url: file, filename: "a.mp4" },
      async () =>
        new Response(null, { headers: { "Estimated-Content-Length": "9000" } }),
    );
    expect(body).toMatchObject({ size: 9000, sizeEstimated: true });
  });

  it("keeps the answer when the size cannot be read", async () => {
    const upstream = { status: "redirect", url: file, filename: "a.mp4" };
    expect(
      (await answer(upstream, async () => new Response(null, { status: 403 })))
        .body,
    ).toEqual(upstream);
    expect(
      (
        await answer(upstream, async () => {
          throw new Error("network");
        })
      ).body,
    ).toEqual(upstream);
  });

  it("does not look for a size on other answers", async () => {
    const { calls } = await answer({ status: "picker", picker: [] }, async () =>
      Response.json({}),
    );
    expect(calls).toHaveLength(1);
  });
});
