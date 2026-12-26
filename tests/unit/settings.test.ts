import { describe, expect, it, vi } from "vitest";

import {
  SETTINGS_STORAGE_KEY,
  SETTINGS_VERSION,
  defaultSettings,
  mergeSettings,
  normalizeSettings,
  parseSettings,
  serializeSettings,
  settingsEqual,
} from "@/lib/settings";
import {
  createSettingsStore,
  type SettingsStorage,
} from "@/lib/settings-store";

function memoryStorage(initial: Record<string, string> = {}): SettingsStorage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe("defaultSettings", () => {
  it("uses the current locale and the default preferences", () => {
    expect(defaultSettings("en")).toEqual({
      version: SETTINGS_VERSION,
      theme: "dark",
      language: "en",
      accessibility: {
        reduceMotion: false,
        reduceTransparency: false,
        haptics: true,
        autoOpenQueue: false,
      },
      video: {
        quality: "1080",
        codec: "h264",
        container: "auto",
        allowH265: false,
        convertGif: true,
      },
      audio: { format: "mp3", bitrate: "128", betterAudio: false },
      metadata: { enabled: true },
      save: { method: "download", alwaysProxy: false },
      filename: { style: "basic" },
      subtitles: { lang: "none" },
      processing: { localProcessing: "disabled" },
      advanced: {
        customInstance: false,
        instanceUrl: "",
        useAccessKey: false,
        accessKey: "",
      },
    });
  });
});

describe("normalizeSettings", () => {
  it("falls back to defaults for a missing value", () => {
    expect(normalizeSettings(null, "fr")).toEqual(defaultSettings("fr"));
  });

  it("defaults to the dark theme and rejects unknown values", () => {
    expect(normalizeSettings({ version: 6, language: "fr" }, "fr").theme).toBe(
      "dark",
    );
    expect(
      normalizeSettings({ version: 6, theme: "sepia" }, "fr").theme,
    ).toBe("dark");
    expect(
      normalizeSettings({ version: 6, theme: "light" }, "fr").theme,
    ).toBe("light");
    expect(
      normalizeSettings({ version: 6, theme: "dark" }, "fr").theme,
    ).toBe("dark");
  });

  it("migrates older settings to the dark theme", () => {
    expect(normalizeSettings({ version: 5, language: "fr" }, "fr").theme).toBe(
      "dark",
    );
  });

  it("fills missing fields and rejects unknown values", () => {
    expect(
      normalizeSettings(
        {
          version: 1,
          language: "de",
          accessibility: { reduceMotion: true },
          video: { quality: "999" },
          audio: { format: "flac", bitrate: "999" },
          metadata: { enabled: "yes" },
        },
        "en",
      ),
    ).toEqual({
      version: SETTINGS_VERSION,
      theme: "dark",
      language: "en",
      accessibility: {
        reduceMotion: true,
        reduceTransparency: false,
        haptics: true,
        autoOpenQueue: false,
      },
      video: {
        quality: "1080",
        codec: "h264",
        container: "auto",
        allowH265: false,
        convertGif: true,
      },
      audio: { format: "mp3", bitrate: "128", betterAudio: false },
      metadata: { enabled: true },
      save: { method: "download", alwaysProxy: false },
      filename: { style: "basic" },
      subtitles: { lang: "none" },
      processing: { localProcessing: "disabled" },
      advanced: {
        customInstance: false,
        instanceUrl: "",
        useAccessKey: false,
        accessKey: "",
      },
    });
  });

  it("keeps the advanced options within the pinned API enums", () => {
    expect(
      normalizeSettings(
        {
          version: 3,
          video: {
            quality: "2160",
            codec: "av1",
            container: "webm",
            allowH265: true,
            convertGif: false,
          },
          audio: { betterAudio: true },
          save: { alwaysProxy: true },
        },
        "fr",
      ),
    ).toMatchObject({
      video: {
        quality: "2160",
        codec: "av1",
        container: "webm",
        allowH265: true,
        convertGif: false,
      },
      audio: { betterAudio: true },
      save: { alwaysProxy: true },
    });
  });

  it("migrates the legacy alwaysProxy placement", () => {
    expect(
      normalizeSettings({ version: 2, privacy: { alwaysProxy: true } }, "fr"),
    ).toMatchObject({ save: { alwaysProxy: true } });
  });

  it("migrates version 4 settings and defaults local processing off", () => {
    const migrated = normalizeSettings(
      {
        version: 4,
        language: "fr",
        save: { method: "share", alwaysProxy: true },
        subtitles: { lang: "fr" },
      },
      "fr",
    );

    expect(migrated.version).toBe(SETTINGS_VERSION);
    expect(migrated.save).toEqual({ method: "share", alwaysProxy: true });
    expect(migrated.subtitles).toEqual({ lang: "fr" });
    expect(migrated.processing).toEqual({ localProcessing: "disabled" });
  });

  it("keeps a valid local processing mode and rejects an unknown one", () => {
    expect(
      normalizeSettings(
        { version: 5, processing: { localProcessing: "forced" } },
        "en",
      ).processing,
    ).toEqual({ localProcessing: "forced" });

    expect(
      normalizeSettings(
        { version: 5, processing: { localProcessing: "sometimes" } },
        "en",
      ).processing,
    ).toEqual({ localProcessing: "disabled" });
  });

  it("migrates the flat version 0 shape", () => {
    expect(
      normalizeSettings(
        {
          language: "en",
          reduceMotion: true,
          reduceTransparency: true,
          quality: "720",
          format: "opus",
          bitrate: "96",
          disableMetadata: true,
        },
        "fr",
      ),
    ).toEqual({
      version: SETTINGS_VERSION,
      theme: "dark",
      language: "en",
      accessibility: {
        reduceMotion: true,
        reduceTransparency: true,
        haptics: true,
        autoOpenQueue: false,
      },
      video: {
        quality: "720",
        codec: "h264",
        container: "auto",
        allowH265: false,
        convertGif: true,
      },
      audio: { format: "opus", bitrate: "96", betterAudio: false },
      metadata: { enabled: false },
      save: { method: "download", alwaysProxy: false },
      filename: { style: "basic" },
      subtitles: { lang: "none" },
      processing: { localProcessing: "disabled" },
      advanced: {
        customInstance: false,
        instanceUrl: "",
        useAccessKey: false,
        accessKey: "",
      },
    });
  });

  it("drops settings from a newer schema", () => {
    expect(
      normalizeSettings(
        {
          version: SETTINGS_VERSION + 1,
          language: "en",
          video: { quality: "360" },
        },
        "fr",
      ),
    ).toEqual(defaultSettings("fr"));
  });
});

describe("parseSettings", () => {
  it("reads a stored value", () => {
    expect(parseSettings(serializeSettings(defaultSettings("en")), "fr")).toEqual(
      defaultSettings("en"),
    );
  });

  it("starts from defaults when the stored value is broken", () => {
    expect(parseSettings("{", "fr")).toEqual(defaultSettings("fr"));
  });
});

describe("mergeSettings", () => {
  it("merges one nested section without losing the others", () => {
    const current = defaultSettings("fr");
    const next = mergeSettings(
      current,
      { audio: { format: "ogg" }, metadata: { enabled: false } },
      "fr",
    );

    expect(next.audio).toEqual({
      format: "ogg",
      bitrate: "128",
      betterAudio: false,
    });
    expect(next.metadata.enabled).toBe(false);
    expect(next.video).toEqual({
      quality: "1080",
      codec: "h264",
      container: "auto",
      allowH265: false,
      convertGif: true,
    });
  });

  it("merges the theme without touching the other sections", () => {
    const next = mergeSettings(
      defaultSettings("fr"),
      { theme: "dark" },
      "fr",
    );

    expect(next.theme).toBe("dark");
    expect(next.language).toBe("fr");
    expect(next.video).toEqual(defaultSettings("fr").video);
  });
});

describe("settingsEqual", () => {
  it("compares the serialized settings", () => {
    expect(settingsEqual(defaultSettings("fr"), defaultSettings("fr"))).toBe(
      true,
    );
    expect(settingsEqual(defaultSettings("fr"), defaultSettings("en"))).toBe(
      false,
    );
  });
});

describe("createSettingsStore", () => {
  it("reads, updates and persists the settings", () => {
    const storage = memoryStorage();
    const store = createSettingsStore("fr", storage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    expect(store.getSnapshot()).toEqual(defaultSettings("fr"));

    store.update({ video: { quality: "480" } });

    expect(store.getSnapshot().video.quality).toBe("480");
    expect(listener).toHaveBeenCalledTimes(1);
    expect(
      JSON.parse(storage.getItem(SETTINGS_STORAGE_KEY) ?? "{}").video.quality,
    ).toBe("480");

    unsubscribe();
  });

  it("restores a stored value on creation", () => {
    const stored = serializeSettings({
      ...defaultSettings("en"),
      audio: { format: "wav", bitrate: "320", betterAudio: false },
    });
    const store = createSettingsStore(
      "en",
      memoryStorage({ [SETTINGS_STORAGE_KEY]: stored }),
    );

    expect(store.getSnapshot().language).toBe("en");
    expect(store.getSnapshot().audio).toEqual({
      format: "wav",
      bitrate: "320",
      betterAudio: false,
    });
    expect(store.getServerSnapshot()).toEqual(defaultSettings("en"));
  });

  it("keeps working when storage refuses to write", () => {
    const storage: SettingsStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    };
    const store = createSettingsStore("fr", storage);

    expect(() => store.update({ metadata: { enabled: false } })).not.toThrow();
    expect(store.getSnapshot().metadata.enabled).toBe(false);
  });

  it("replaces, resets and clears the stored settings", () => {
    const storage = memoryStorage();
    const store = createSettingsStore("fr", storage);
    const listener = vi.fn();
    store.subscribe(listener);

    store.replace({
      version: SETTINGS_VERSION,
      theme: "auto",
      language: "en",
      accessibility: { haptics: false, autoOpenQueue: true },
      advanced: {
        customInstance: true,
        instanceUrl: "https://cobalt.example",
      },
    });

    expect(store.getSnapshot().language).toBe("en");
    expect(store.getSnapshot().accessibility).toMatchObject({
      haptics: false,
      autoOpenQueue: true,
    });
    expect(store.getSnapshot().advanced).toMatchObject({
      customInstance: true,
      instanceUrl: "https://cobalt.example",
    });

    store.reset();
    expect(store.getSnapshot()).toEqual(defaultSettings("fr"));
    expect(
      JSON.parse(storage.getItem(SETTINGS_STORAGE_KEY) ?? "{}").version,
    ).toBe(SETTINGS_VERSION);

    store.clear();
    expect(storage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();
    expect(store.getSnapshot()).toEqual(defaultSettings("fr"));
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("clamps very long instance values", () => {
    const store = createSettingsStore("fr", memoryStorage());
    store.update({
      advanced: {
        instanceUrl: "https://x".repeat(500),
        accessKey: "k".repeat(500),
      },
    });

    expect(store.getSnapshot().advanced.instanceUrl.length).toBeLessThanOrEqual(
      300,
    );
    expect(store.getSnapshot().advanced.accessKey.length).toBeLessThanOrEqual(
      256,
    );
  });
});
