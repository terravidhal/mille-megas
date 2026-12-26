import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_API_URL } from "@/lib/api";
import {
  AuthError,
  SessionManager,
  authErrorKindFromCode,
  createSession,
  getServerInfo,
  isAuthRetryableCode,
} from "@/lib/auth";

function stubFetch(value: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(value);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getServerInfo", () => {
  it("reads the sitekey and services from the server info", async () => {
    const fetchMock = stubFetch(
      jsonResponse({
        cobalt: {
          version: "11.8",
          turnstileSitekey: "1x00000000000000000000AA",
          services: ["YouTube", "Vimeo"],
        },
        git: { commit: "b560379" },
      }),
    );

    const info = await getServerInfo();

    expect(info).toEqual({
      sitekey: "1x00000000000000000000AA",
      services: ["YouTube", "Vimeo"],
      version: "11.8",
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${DEFAULT_API_URL}/`);
    expect(init).toMatchObject({
      method: "GET",
      credentials: "omit",
      cache: "no-store",
    });
  });

  it("returns no sitekey when Turnstile is disabled", async () => {
    stubFetch(jsonResponse({ cobalt: { version: "11.8", services: [] } }));

    await expect(getServerInfo()).resolves.toEqual({
      sitekey: null,
      services: [],
      version: "11.8",
    });
  });

  it("maps an HTTP failure to an auth error", async () => {
    stubFetch(new Response("nope", { status: 503 }));

    await expect(getServerInfo()).rejects.toMatchObject({
      kind: "http",
      status: 503,
    });
  });

  it("maps a network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    await expect(getServerInfo()).rejects.toMatchObject({ kind: "network" });
  });
});

describe("createSession", () => {
  it("exchanges a Turnstile token and reads the TTL", async () => {
    const fetchMock = stubFetch(jsonResponse({ token: "jwt-token", exp: 118 }));

    await expect(createSession("turnstile-token")).resolves.toEqual({
      token: "jwt-token",
      ttlSeconds: 118,
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${DEFAULT_API_URL}/session`);
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({
      "cf-turnstile-response": "turnstile-token",
    });
  });

  it("maps a rejected Turnstile challenge", async () => {
    stubFetch(
      jsonResponse(
        { status: "error", error: { code: "error.api.auth.turnstile.invalid" } },
        400,
      ),
    );

    await expect(createSession("bad")).rejects.toMatchObject({
      kind: "turnstile_invalid",
      status: 400,
    });
  });

  it("keeps the rate limit delay", async () => {
    stubFetch(
      jsonResponse(
        {
          status: "error",
          error: { code: "error.api.rate_exceeded", context: { limit: 9 } },
        },
        429,
      ),
    );

    await expect(createSession("token")).rejects.toMatchObject({
      kind: "rate_exceeded",
      limit: 9,
    });
  });

  it("treats an empty successful answer as a parse error", async () => {
    stubFetch(new Response("", { status: 200 }));

    await expect(createSession("token")).rejects.toMatchObject({
      kind: "parse",
    });
  });
});

describe("SessionManager", () => {
  function setup(overrides: {
    now?: () => number;
    fetchServerInfo?: () => Promise<{
      sitekey: string | null;
      services: string[];
      version: string | null;
    }>;
    getTurnstileToken?: (sitekey: string) => Promise<string>;
    exchangeToken?: (token: string) => Promise<{
      token: string;
      ttlSeconds: number;
    }>;
  } = {}) {
    const calls = { info: 0, challenge: 0, exchange: 0 };

    const manager = new SessionManager({
      now: overrides.now ?? (() => 1_000),
      refreshMarginMs: 20_000,
      fetchServerInfo:
        overrides.fetchServerInfo ??
        (async () => {
          calls.info += 1;
          return { sitekey: "site", services: [], version: null };
        }),
      getTurnstileToken:
        overrides.getTurnstileToken ??
        (async (sitekey) => {
          calls.challenge += 1;
          return `ts-${calls.challenge}-${sitekey}`;
        }),
      exchangeToken:
        overrides.exchangeToken ??
        (async (token) => {
          calls.exchange += 1;
          return { token: `jwt-${calls.exchange}-${token}`, ttlSeconds: 120 };
        }),
    });

    return { manager, calls };
  }

  it("discovers the sitekey, solves it and caches the JWT", async () => {
    const { manager, calls } = setup();

    await expect(manager.getToken()).resolves.toBe("jwt-1-ts-1-site");
    await expect(manager.getToken()).resolves.toBe("jwt-1-ts-1-site");

    expect(calls).toEqual({ info: 1, challenge: 1, exchange: 1 });
  });

  it("renews the JWT before it expires", async () => {
    let clock = 1_000;
    const { manager, calls } = setup({ now: () => clock });

    await manager.getToken();
    clock += 120_000 - 20_000 + 1;

    await expect(manager.getToken()).resolves.toBe("jwt-2-ts-2-site");
    expect(calls).toEqual({ info: 1, challenge: 2, exchange: 2 });
  });

  it("forces a new challenge and a new JWT", async () => {
    const { manager, calls } = setup();

    await manager.getToken();
    await expect(manager.getToken({ force: true })).resolves.toBe(
      "jwt-2-ts-2-site",
    );

    expect(calls).toEqual({ info: 2, challenge: 2, exchange: 2 });
  });

  it("returns null and never challenges when no sitekey is exposed", async () => {
    const challenge = vi.fn();
    const exchange = vi.fn();
    let info = 0;
    const manager = new SessionManager({
      now: () => 1_000,
      fetchServerInfo: async () => {
        info += 1;
        return { sitekey: null, services: [], version: null };
      },
      getTurnstileToken: challenge,
      exchangeToken: exchange,
    });

    await expect(manager.getToken()).resolves.toBeNull();
    await expect(manager.getToken()).resolves.toBeNull();

    expect(info).toBe(1);
    expect(challenge).not.toHaveBeenCalled();
    expect(exchange).not.toHaveBeenCalled();
  });

  it("tolerates a first discovery failure and retries later", async () => {
    let attempt = 0;
    const challenge = vi.fn().mockResolvedValue("ts");
    const exchange = vi
      .fn()
      .mockResolvedValue({ token: "jwt", ttlSeconds: 120 });
    const manager = new SessionManager({
      now: () => 1_000,
      fetchServerInfo: async () => {
        attempt += 1;
        if (attempt === 1) throw new AuthError("network");
        return { sitekey: "site", services: [], version: null };
      },
      getTurnstileToken: challenge,
      exchangeToken: exchange,
    });

    await expect(manager.getToken()).resolves.toBeNull();
    await expect(manager.getToken()).resolves.toBe("jwt");

    expect(attempt).toBe(2);
    expect(challenge).toHaveBeenCalledWith("site");
    expect(exchange).toHaveBeenCalledWith("ts");
  });

  it("surfaces a discovery failure when forced", async () => {
    const manager = new SessionManager({
      now: () => 1_000,
      fetchServerInfo: async () => {
        throw new AuthError("timeout");
      },
      getTurnstileToken: vi.fn(),
      exchangeToken: vi.fn(),
    });

    await expect(manager.getToken({ force: true })).rejects.toMatchObject({
      kind: "timeout",
    });
  });

  it("does not cache a failed exchange", async () => {
    let attempt = 0;
    const challenge = vi.fn().mockResolvedValue("ts");
    const exchange = vi.fn(async () => {
      attempt += 1;
      if (attempt === 1) throw new AuthError("turnstile_invalid");
      return { token: "jwt", ttlSeconds: 120 };
    });
    const manager = new SessionManager({
      now: () => 1_000,
      fetchServerInfo: async () => ({
        sitekey: "site",
        services: [],
        version: null,
      }),
      getTurnstileToken: challenge,
      exchangeToken: exchange,
    });

    await expect(manager.getToken()).rejects.toMatchObject({
      kind: "turnstile_invalid",
    });
    await expect(manager.getToken()).resolves.toBe("jwt");

    expect(challenge).toHaveBeenCalledTimes(2);
    expect(exchange).toHaveBeenCalledTimes(2);
  });
});

describe("auth error codes", () => {
  it("maps the API auth codes", () => {
    expect(authErrorKindFromCode("error.api.auth.turnstile.invalid")).toBe(
      "turnstile_invalid",
    );
    expect(authErrorKindFromCode("error.api.auth.jwt.invalid")).toBe(
      "jwt_invalid",
    );
    expect(authErrorKindFromCode("error.api.auth.key.ip_not_allowed")).toBe(
      "key_ip_not_allowed",
    );
    expect(authErrorKindFromCode("error.api.auth.key.unknown")).toBe(
      "key_invalid",
    );
    expect(authErrorKindFromCode("error.api.youtube.login")).toBeNull();
    expect(authErrorKindFromCode(undefined)).toBeNull();
  });

  it("only retries JWT failures", () => {
    expect(isAuthRetryableCode("error.api.auth.jwt.invalid")).toBe(true);
    expect(isAuthRetryableCode("error.api.auth.jwt.missing")).toBe(true);
    expect(isAuthRetryableCode("error.api.auth.turnstile.invalid")).toBe(false);
    expect(isAuthRetryableCode(undefined)).toBe(false);
  });
});
