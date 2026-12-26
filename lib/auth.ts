import { getApiBaseUrl } from "./api";

const DISCOVERY_TIMEOUT_MS = 8_000;
const SESSION_TIMEOUT_MS = 15_000;
const DEFAULT_REFRESH_MARGIN_MS = 20_000;

export type AuthErrorKind =
  | "not_configured"
  | "turnstile_missing"
  | "turnstile_invalid"
  | "turnstile_unavailable"
  | "jwt_missing"
  | "jwt_invalid"
  | "key_missing"
  | "key_invalid"
  | "key_not_found"
  | "key_ip_not_allowed"
  | "key_ua_not_allowed"
  | "rate_exceeded"
  | "network"
  | "timeout"
  | "http"
  | "parse";

export class AuthError extends Error {
  readonly kind: AuthErrorKind;
  readonly status?: number;
  readonly limit?: number;

  constructor(
    kind: AuthErrorKind,
    options: { status?: number; limit?: number } = {},
  ) {
    super(`Authentication failure: ${kind}`);
    this.name = "AuthError";
    this.kind = kind;
    this.status = options.status;
    this.limit = options.limit;
  }
}

export interface ServerInfo {
  sitekey: string | null;
  services: string[];
  version: string | null;
}

export interface SessionToken {
  token: string;
  ttlSeconds: number;
}

const KEY_ERROR_KINDS: Record<string, AuthErrorKind> = {
  missing: "key_missing",
  invalid: "key_invalid",
  not_found: "key_not_found",
  ip_not_allowed: "key_ip_not_allowed",
  ua_not_allowed: "key_ua_not_allowed",
  invalid_ip: "key_invalid",
};

const API_AUTH_KINDS: Record<string, AuthErrorKind> = {
  "error.api.auth.not_configured": "not_configured",
  "error.api.auth.turnstile.missing": "turnstile_missing",
  "error.api.auth.turnstile.invalid": "turnstile_invalid",
  "error.api.auth.jwt.missing": "jwt_missing",
  "error.api.auth.jwt.invalid": "jwt_invalid",
  "error.api.rate_exceeded": "rate_exceeded",
};

export function authErrorKindFromCode(code?: string): AuthErrorKind | null {
  if (!code) return null;

  if (code.startsWith("error.api.auth.key.")) {
    const tail = code.slice("error.api.auth.key.".length);
    return KEY_ERROR_KINDS[tail] ?? "key_invalid";
  }

  return API_AUTH_KINDS[code] ?? null;
}

export function isAuthRetryableCode(code?: string): boolean {
  return (
    code === "error.api.auth.jwt.missing" ||
    code === "error.api.auth.jwt.invalid"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function transportError(error: unknown): AuthError {
  if (error instanceof AuthError) return error;
  if (
    error instanceof DOMException &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  ) {
    return new AuthError("timeout");
  }
  return new AuthError("network");
}

async function readJson(response: Response): Promise<unknown> {
  let text: string;
  try {
    text = await response.text();
  } catch (error) {
    throw transportError(error);
  }

  if (!text) return undefined;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

export async function getServerInfo(
  signal?: AbortSignal,
): Promise<ServerInfo> {
  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}/`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: signal ?? AbortSignal.timeout(DISCOVERY_TIMEOUT_MS),
    });
  } catch (error) {
    throw transportError(error);
  }

  if (!response.ok) {
    throw new AuthError("http", { status: response.status });
  }

  const payload = await readJson(response);
  if (!isRecord(payload)) throw new AuthError("parse");

  const cobalt = isRecord(payload.cobalt) ? payload.cobalt : {};
  const sitekey =
    typeof cobalt.turnstileSitekey === "string" &&
    cobalt.turnstileSitekey.length > 0
      ? cobalt.turnstileSitekey
      : null;
  const services = Array.isArray(cobalt.services)
    ? cobalt.services.filter((value): value is string => typeof value === "string")
    : [];
  const version =
    typeof cobalt.version === "string" ? cobalt.version : null;

  return { sitekey, services, version };
}

export async function createSession(
  turnstileToken: string,
  signal?: AbortSignal,
): Promise<SessionToken> {
  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}/session`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "cf-turnstile-response": turnstileToken,
      },
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: signal ?? AbortSignal.timeout(SESSION_TIMEOUT_MS),
    });
  } catch (error) {
    throw transportError(error);
  }

  const payload = await readJson(response);

  if (
    isRecord(payload) &&
    typeof payload.token === "string" &&
    typeof payload.exp === "number"
  ) {
    return { token: payload.token, ttlSeconds: payload.exp };
  }

  const errorDetails = isRecord(payload) && isRecord(payload.error)
    ? payload.error
    : undefined;
  const code =
    errorDetails && typeof errorDetails.code === "string"
      ? errorDetails.code
      : undefined;
  const kind = authErrorKindFromCode(code);

  if (kind) {
    const context = errorDetails && isRecord(errorDetails.context)
      ? errorDetails.context
      : undefined;
    const limit =
      context && typeof context.limit === "number" ? context.limit : undefined;
    throw new AuthError(kind, { status: response.status, limit });
  }

  if (!response.ok) {
    throw new AuthError("http", { status: response.status });
  }

  throw new AuthError("parse");
}

export interface SessionManagerOptions {
  now?: () => number;
  refreshMarginMs?: number;
  fetchServerInfo?: (signal?: AbortSignal) => Promise<ServerInfo>;
  exchangeToken?: (
    turnstileToken: string,
    signal?: AbortSignal,
  ) => Promise<SessionToken>;
  getTurnstileToken: (
    sitekey: string,
    signal?: AbortSignal,
  ) => Promise<string>;
}

export interface GetTokenOptions {
  force?: boolean;
}

interface CachedSession {
  token: string;
  expiresAt: number;
}

export class SessionManager {
  private cached: CachedSession | null = null;
  private sitekey: string | null | undefined = undefined;

  private readonly now: () => number;
  private readonly refreshMarginMs: number;
  private readonly fetchServerInfo: (
    signal?: AbortSignal,
  ) => Promise<ServerInfo>;
  private readonly exchangeToken: (
    turnstileToken: string,
    signal?: AbortSignal,
  ) => Promise<SessionToken>;
  private readonly getTurnstileToken: (
    sitekey: string,
    signal?: AbortSignal,
  ) => Promise<string>;

  constructor(options: SessionManagerOptions) {
    this.now = options.now ?? Date.now;
    this.refreshMarginMs = options.refreshMarginMs ?? DEFAULT_REFRESH_MARGIN_MS;
    this.fetchServerInfo = options.fetchServerInfo ?? getServerInfo;
    this.exchangeToken = options.exchangeToken ?? createSession;
    this.getTurnstileToken = options.getTurnstileToken;
  }

  invalidate(): void {
    this.cached = null;
  }

  peek(): string | null {
    if (!this.cached) return null;
    return this.cached.expiresAt - this.refreshMarginMs > this.now()
      ? this.cached.token
      : null;
  }

  async getToken(options: GetTokenOptions = {}): Promise<string | null> {
    const force = options.force ?? false;

    if (!force) {
      const fresh = this.peek();
      if (fresh) return fresh;
    }

    this.cached = null;

    const sitekey = await this.resolveSitekey(force);
    if (!sitekey) {
      this.cached = null;
      return null;
    }

    const turnstileToken = await this.getTurnstileToken(sitekey);
    const session = await this.exchangeToken(turnstileToken);

    this.cached = {
      token: session.token,
      expiresAt: this.now() + session.ttlSeconds * 1000,
    };

    return this.cached.token;
  }

  private async resolveSitekey(force: boolean): Promise<string | null> {
    if (this.sitekey !== undefined && !force) return this.sitekey;

    try {
      const info = await this.fetchServerInfo();
      this.sitekey = info.sitekey;
      return this.sitekey;
    } catch (error) {
      if (force) throw error;
      // A failed discovery must not block the no-auth path: the media request
      // that follows reports the real transport problem with the same mapping.
      this.sitekey = undefined;
      return null;
    }
  }
}
