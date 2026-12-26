import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ApiTransportError,
  DEFAULT_API_URL,
  MEDIA_PROXY_PATH,
  getApiBaseUrl,
  requestMedia,
} from "@/lib/api";

const body = {
  url: "https://vimeo.com/288386543",
  downloadMode: "auto" as const,
  videoQuality: "360" as const,
  filenameStyle: "basic" as const,
  disableMetadata: false,
  localProcessing: "disabled" as const,
};

describe("getApiBaseUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the production API by default", () => {
    expect(getApiBaseUrl()).toBe(DEFAULT_API_URL);
  });

  it("uses the configured URL and removes trailing slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://127.0.0.1:9000///");
    expect(getApiBaseUrl()).toBe("http://127.0.0.1:9000");
  });
});

describe("requestMedia", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts JSON and returns a tunnel response", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "tunnel",
          url: "https://api.example/tunnel?id=test",
          filename: "video.mp4",
        }),
        { status: 200 },
      ),
    );

    const result = await requestMedia(body);

    expect(result).toEqual({
      status: "tunnel",
      url: "https://api.example/tunnel?id=test",
      filename: "video.mp4",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(MEDIA_PROXY_PATH);
    expect(init).toMatchObject({
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
    });
    expect(init.headers).not.toHaveProperty("Authorization");
    expect(JSON.parse(init.body)).toEqual(body);
  });

  it("sends the bearer token when a session token is provided", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "tunnel",
          url: "https://api.example/tunnel?id=test",
          filename: "video.mp4",
        }),
        { status: 200 },
      ),
    );

    await requestMedia(body, { token: "jwt-token" });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers).toMatchObject({
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: "Bearer jwt-token",
    });
  });

  it("posts straight to a custom instance with an Api-Key", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "tunnel",
          url: "https://instance.example/tunnel?id=test",
          filename: "video.mp4",
        }),
        { status: 200 },
      ),
    );

    await requestMedia(body, {
      direct: { baseUrl: "https://instance.example/", apiKey: "secret-key" },
      token: "ignored-jwt",
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://instance.example/");
    expect(init.headers).toMatchObject({
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: "Api-Key secret-key",
    });
    expect(JSON.parse(init.body)).toEqual(body);
  });

  it("omits the key for a custom instance without one", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "tunnel",
          url: "https://instance.example/tunnel?id=test",
          filename: "video.mp4",
        }),
        { status: 200 },
      ),
    );

    await requestMedia(body, {
      direct: { baseUrl: "https://instance.example", apiKey: null },
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://instance.example/");
    expect(init.headers).not.toHaveProperty("Authorization");
  });

  it("returns domain errors even when the HTTP status is 400", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "error",
          error: { code: "error.api.youtube.login" },
        }),
        { status: 400 },
      ),
    );

    const result = await requestMedia(body);

    expect(result).toEqual({
      status: "error",
      error: { code: "error.api.youtube.login" },
    });
  });

  it("throws an HTTP transport error for a non-JSON failure", async () => {
    fetchMock.mockResolvedValue(new Response("bad gateway", { status: 502 }));

    await expect(requestMedia(body)).rejects.toMatchObject({
      kind: "http",
      status: 502,
    });
  });

  it("throws a parse error for an empty successful body", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 200 }));

    await expect(requestMedia(body)).rejects.toMatchObject({ kind: "parse" });
  });

  it("throws a network error when fetch rejects", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(requestMedia(body)).rejects.toMatchObject({ kind: "network" });
  });

  it("throws a timeout error when the signal aborts", async () => {
    fetchMock.mockRejectedValue(new DOMException("timed out", "TimeoutError"));

    const failure = await requestMedia(body).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(ApiTransportError);
    expect(failure).toMatchObject({ kind: "timeout" });
  });
});
