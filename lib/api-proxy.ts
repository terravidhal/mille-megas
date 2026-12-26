import { isIP } from "node:net";

import { getApiBaseUrl } from "./api";
import { analyzeUrl } from "./services";

const MAX_BODY_BYTES = 4096;
const UPSTREAM_TIMEOUT_MS = 30_000;
const BUCKET_LIMIT = 10_000;
const SIZE_TIMEOUT_MS = 2_000;

export interface ProxyErrorContext {
  service?: string;
  limit?: number;
}

export interface ProxyFailure {
  ok: false;
  status: number;
  code: string;
  context?: ProxyErrorContext;
}

export interface ProxySuccess {
  ok: true;
  body: Record<string, unknown>;
}

const PASSTHROUGH_KEYS = [
  "audioBitrate",
  "audioFormat",
  "downloadMode",
  "filenameStyle",
  "youtubeVideoCodec",
  "youtubeVideoContainer",
  "videoQuality",
  "youtubeDubLang",
  "subtitleLang",
  "disableMetadata",
  "allowH265",
  "convertGif",
  "tiktokFullAudio",
  "alwaysProxy",
  "youtubeHLS",
  "youtubeBetterAudio",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseMediaBody(raw: string): ProxySuccess | ProxyFailure {
  if (raw.length > MAX_BODY_BYTES) {
    return { ok: false, status: 413, code: "error.api.invalid_body" };
  }

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { ok: false, status: 400, code: "error.api.invalid_body" };
  }

  if (!isRecord(value) || typeof value.url !== "string") {
    return { ok: false, status: 400, code: "error.api.link.missing" };
  }

  const analysis = analyzeUrl(value.url);

  if (analysis.kind === "empty") {
    return { ok: false, status: 400, code: "error.api.link.missing" };
  }

  if (analysis.kind === "closed") {
    return {
      ok: false,
      status: 400,
      code: "error.api.service.disabled",
      context: { service: analysis.service },
    };
  }

  if (analysis.kind !== "allowed") {
    return { ok: false, status: 400, code: "error.api.link.invalid" };
  }

  const body: Record<string, unknown> = {
    url: analysis.url,
    localProcessing:
      value.localProcessing === "preferred" ||
      value.localProcessing === "forced"
        ? value.localProcessing
        : "disabled",
  };
  for (const key of PASSTHROUGH_KEYS) {
    if (key in value) body[key] = value[key];
  }

  return { ok: true, body };
}

export function clientIp(headers: Headers): string | null {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  return null;
}

function normalizeHost(value: string): string {
  return value.trim().toLowerCase().replace(/:(?:80|443)$/, "");
}

export function isAllowedOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return true;

  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }

  const forwardedHost = headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host = forwardedHost || headers.get("host")?.trim();
  if (!host) return false;

  return normalizeHost(parsed.host) === normalizeHost(host);
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export class FixedWindowRateLimiter {
  private readonly buckets = new Map<
    string,
    { count: number; resetAt: number }
  >();

  constructor(
    private readonly windowMs: number,
    private readonly max: number,
    private readonly now: () => number = Date.now,
  ) {}

  hit(key: string): RateLimitDecision {
    const at = this.now();
    const bucket = this.buckets.get(key);

    if (!bucket || at >= bucket.resetAt) {
      this.buckets.set(key, { count: 1, resetAt: at + this.windowMs });
      if (this.buckets.size > BUCKET_LIMIT) this.prune(at);
      return {
        allowed: this.max > 0,
        remaining: Math.max(0, this.max - 1),
        retryAfterSeconds: Math.ceil(this.windowMs / 1000),
      };
    }

    bucket.count += 1;
    return {
      allowed: bucket.count <= this.max,
      remaining: Math.max(0, this.max - bucket.count),
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - at) / 1000)),
    };
  }

  private prune(at: number): void {
    for (const [key, bucket] of this.buckets) {
      if (at >= bucket.resetAt) this.buckets.delete(key);
    }
  }
}

export interface MediaProxyConfig {
  apiBaseUrl: string;
  apiKey: string | null;
  windowSeconds: number;
  maxRequests: number;
}

export interface MediaProxyOptions {
  config?: MediaProxyConfig;
  limiter?: FixedWindowRateLimiter;
  fetchImpl?: typeof fetch;
}

function positiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

let sharedConfig: MediaProxyConfig | null = null;
let sharedLimiter: FixedWindowRateLimiter | null = null;

function resolveConfig(): MediaProxyConfig {
  if (!sharedConfig) {
    sharedConfig = {
      apiBaseUrl: getApiBaseUrl(),
      apiKey: process.env.MILLE_MORALES_API_KEY?.trim() || null,
      windowSeconds: positiveInteger(process.env.WEB_API_RATE_WINDOW, 60),
      maxRequests: positiveInteger(process.env.WEB_API_RATE_MAX, 20),
    };
  }
  return sharedConfig;
}

function resolveLimiter(config: MediaProxyConfig): FixedWindowRateLimiter {
  if (!sharedLimiter) {
    sharedLimiter = new FixedWindowRateLimiter(
      config.windowSeconds * 1000,
      config.maxRequests,
    );
  }
  return sharedLimiter;
}

function errorResponse(
  status: number,
  code: string,
  context?: ProxyErrorContext,
  extraHeaders: Record<string, string> = {},
): Response {
  return Response.json(
    { status: "error", error: { code, context } },
    { status, headers: { "Cache-Control": "no-store", ...extraHeaders } },
  );
}

function headerSize(headers: Headers, name: string): number | null {
  const value = Number.parseInt(headers.get(name) ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : null;
}

// Adds the file size to a ready answer. The address comes from our own API,
// never from the visitor. The body is dropped as soon as the headers are read,
// and any failure simply leaves the size out.
async function withSize(
  text: string,
  fetchImpl: typeof fetch,
  forwarded: Record<string, string>,
): Promise<string> {
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return text;
  }
  if (
    !isRecord(payload) ||
    (payload.status !== "tunnel" && payload.status !== "redirect") ||
    typeof payload.url !== "string" ||
    !/^https?:\/\//.test(payload.url)
  ) {
    return text;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SIZE_TIMEOUT_MS);
  try {
    const response = await fetchImpl(payload.url, {
      headers: payload.status === "tunnel" ? forwarded : {},
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) return text;
    const exact = headerSize(response.headers, "content-length");
    const size =
      exact ?? headerSize(response.headers, "estimated-content-length");
    if (!size) return text;
    return JSON.stringify({ ...payload, size, sizeEstimated: exact === null });
  } catch {
    return text;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

export async function handleMediaProxy(
  request: Request,
  options: MediaProxyOptions = {},
): Promise<Response> {
  if (request.method !== "POST") {
    return errorResponse(405, "error.api.invalid_body", undefined, {
      Allow: "POST",
    });
  }

  const config = options.config ?? resolveConfig();
  const limiter = options.limiter ?? resolveLimiter(config);
  const fetchImpl = options.fetchImpl ?? fetch;

  const ip = clientIp(request.headers);
  const decision = limiter.hit(ip ?? "unknown");

  if (!decision.allowed) {
    return errorResponse(
      429,
      "error.api.rate_exceeded",
      { limit: config.windowSeconds },
      { "Retry-After": String(decision.retryAfterSeconds) },
    );
  }

  if (!isAllowedOrigin(request.headers)) {
    return errorResponse(403, "error.api.auth.key.invalid");
  }

  const declaredLength = Number.parseInt(
    request.headers.get("content-length") ?? "",
    10,
  );
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return errorResponse(413, "error.api.invalid_body");
  }

  const raw = await request.text();
  const parsed = parseMediaBody(raw);

  if (!parsed.ok) {
    return errorResponse(parsed.status, parsed.code, parsed.context);
  }

  const headers = new Headers({
    Accept: "application/json",
    "Content-Type": "application/json",
  });

  const incoming = request.headers.get("authorization");
  if (incoming && /^Bearer\s+/i.test(incoming)) {
    headers.set("Authorization", incoming);
  } else if (config.apiKey) {
    headers.set("Authorization", `Api-Key ${config.apiKey}`);
  }

  if (ip && isIP(ip)) {
    headers.set("X-Forwarded-For", ip);
    headers.set("X-Real-IP", ip);
  }

  let upstream: Response;
  try {
    upstream = await fetchImpl(
      `${config.apiBaseUrl.replace(/\/+$/, "")}/`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(parsed.body),
        cache: "no-store",
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      },
    );
  } catch {
    return errorResponse(502, "error.api.unreachable");
  }

  const answer = await upstream.text().catch(() => "");
  const text = upstream.ok
    ? await withSize(
        answer,
        fetchImpl,
        ip && isIP(ip) ? { "X-Forwarded-For": ip, "X-Real-IP": ip } : {},
      )
    : answer;

  return new Response(text, {
    status: upstream.status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}
