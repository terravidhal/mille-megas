import type { Settings } from "./settings";

export interface CustomInstance {
  baseUrl: string;
  apiKey: string | null;
}

export type InstanceValidation =
  | { ok: true; baseUrl: string }
  | { ok: false; reason: "empty" | "invalid" };

const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

// Accepts a full http(s) address or a bare host, and returns a clean base URL
// with no trailing slash. Any other scheme, empty host or embedded credentials
// is rejected so the browser never contacts an unexpected place.
export function validateInstanceUrl(raw: string): InstanceValidation {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: "empty" };

  const scheme = SCHEME.exec(trimmed)?.[1]?.toLowerCase();
  if (scheme && scheme !== "http" && scheme !== "https") {
    return { ok: false, reason: "invalid" };
  }

  const candidate = scheme ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, reason: "invalid" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: "invalid" };
  }
  if (!parsed.hostname) return { ok: false, reason: "invalid" };
  if (parsed.username || parsed.password) return { ok: false, reason: "invalid" };

  const path = parsed.pathname.replace(/\/+$/, "");
  return { ok: true, baseUrl: `${parsed.origin}${path}` };
}

// Returns the direct endpoint when the custom instance is enabled and valid.
// The access key is only attached when both the switch and a key are present.
export function customInstanceFromSettings(
  settings: Settings,
): CustomInstance | null {
  if (!settings.advanced.customInstance) return null;

  const validation = validateInstanceUrl(settings.advanced.instanceUrl);
  if (!validation.ok) return null;

  const key = settings.advanced.useAccessKey
    ? settings.advanced.accessKey.trim()
    : "";

  return { baseUrl: validation.baseUrl, apiKey: key || null };
}
