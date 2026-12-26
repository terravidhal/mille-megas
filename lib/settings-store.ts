import type { Locale } from "./locales";
import {
  SETTINGS_STORAGE_KEY,
  defaultSettings,
  mergeSettings,
  normalizeSettings,
  parseSettings,
  serializeSettings,
  settingsEqual,
  type Settings,
  type SettingsUpdate,
} from "./settings";

export interface SettingsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface SettingsStore {
  getSnapshot(): Settings;
  getServerSnapshot(): Settings;
  subscribe(listener: () => void): () => void;
  update(patch: SettingsUpdate): Settings;
  replace(value: unknown): Settings;
  reset(): Settings;
  clear(): Settings;
}

function readLocalStorage(): SettingsStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readSnapshot(
  storage: SettingsStorage | null,
  locale: Locale,
  fallback: Settings,
): Settings {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    return raw === null ? fallback : parseSettings(raw, locale);
  } catch {
    return fallback;
  }
}

export function createSettingsStore(
  locale: Locale,
  storage?: SettingsStorage | null,
): SettingsStore {
  const resolvedStorage = storage === undefined ? readLocalStorage() : storage;
  const serverSnapshot = defaultSettings(locale);
  let snapshot = readSnapshot(resolvedStorage, locale, serverSnapshot);
  const listeners = new Set<() => void>();

  function emit() {
    for (const listener of [...listeners]) listener();
  }

  function reload() {
    const next = readSnapshot(resolvedStorage, locale, serverSnapshot);
    if (settingsEqual(next, snapshot)) return;
    snapshot = next;
    emit();
  }

  function persist(next: Settings) {
    try {
      resolvedStorage?.setItem(SETTINGS_STORAGE_KEY, serializeSettings(next));
    } catch (error) {
      void error;
    }
  }

  function update(patch: SettingsUpdate): Settings {
    const next = mergeSettings(snapshot, patch, locale);
    snapshot = next;
    persist(next);
    emit();
    return next;
  }

  function replace(value: unknown): Settings {
    const next = normalizeSettings(value, locale);
    snapshot = next;
    persist(next);
    emit();
    return next;
  }

  function reset(): Settings {
    const next = defaultSettings(locale);
    snapshot = next;
    persist(next);
    emit();
    return next;
  }

  function clear(): Settings {
    const next = defaultSettings(locale);
    snapshot = next;
    try {
      resolvedStorage?.removeItem?.(SETTINGS_STORAGE_KEY);
    } catch (error) {
      void error;
    }
    emit();
    return next;
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);

    let onStorage: ((event: StorageEvent) => void) | null = null;
    if (
      typeof window !== "undefined" &&
      resolvedStorage === window.localStorage
    ) {
      onStorage = (event) => {
        if (event.key === SETTINGS_STORAGE_KEY || event.key === null) reload();
      };
      window.addEventListener("storage", onStorage);
    }

    return () => {
      listeners.delete(listener);
      if (onStorage) window.removeEventListener("storage", onStorage);
    };
  }

  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => serverSnapshot,
    subscribe,
    update,
    replace,
    reset,
    clear,
  };
}
