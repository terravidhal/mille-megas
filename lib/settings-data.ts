import type { Locale } from "./locales";
import {
  SETTINGS_VERSION,
  normalizeSettings,
  type Settings,
} from "./settings";

export type SettingsImportFailure = "empty" | "json" | "shape" | "version";

export type SettingsImportResult =
  | { ok: true; settings: Settings }
  | { ok: false; reason: SettingsImportFailure };

// Keys that prove an imported object is really a settings document. An empty
// object or an unrelated JSON file is refused instead of silently resetting
// everything to the defaults.
const KNOWN_KEYS = new Set([
  "version",
  "theme",
  "language",
  "accessibility",
  "video",
  "audio",
  "metadata",
  "save",
  "filename",
  "subtitles",
  "processing",
  "advanced",
  "privacy",
  "disableMetadata",
  "reduceMotion",
  "reduceTransparency",
  "alwaysProxy",
  "savingMethod",
  "filenameStyle",
  "subtitleLang",
  "localProcessing",
  "quality",
  "format",
  "bitrate",
]);

export function importSettings(
  raw: string,
  locale: Locale,
): SettingsImportResult {
  const text = raw.trim();
  if (!text) return { ok: false, reason: "empty" };

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, reason: "json" };
  }

  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, reason: "shape" };
  }

  const record = value as Record<string, unknown>;

  if (
    typeof record.version === "number" &&
    record.version > SETTINGS_VERSION
  ) {
    return { ok: false, reason: "version" };
  }

  const keys = Object.keys(record);
  if (keys.length === 0 || !keys.some((key) => KNOWN_KEYS.has(key))) {
    return { ok: false, reason: "shape" };
  }

  return { ok: true, settings: normalizeSettings(record, locale) };
}

export function settingsToJson(settings: Settings): string {
  return JSON.stringify(settings, null, 2);
}

export function settingsFileName(): string {
  return "mille-megas-settings.json";
}

const STORAGE_PREFIXES = ["mille-morales.", "mille-megas."];

function clearStorage(storage: Storage): void {
  const doomed: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key && STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      doomed.push(key);
    }
  }
  for (const key of doomed) storage.removeItem(key);
}

// Clears the keys this site owns in both storages, plus any Cache Storage
// entries (used by the installed app). It never touches other sites' data.
export async function clearBrowserData(): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    clearStorage(window.localStorage);
  } catch {
    // Storage can be disabled; nothing else to clear.
  }

  try {
    clearStorage(window.sessionStorage);
  } catch {
    // Storage can be disabled; nothing else to clear.
  }

  try {
    if (typeof caches !== "undefined") {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
    }
  } catch {
    // Cache Storage can be unavailable (private mode, old browser).
  }
}
