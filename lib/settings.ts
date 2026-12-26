import {
  isSubtitleLang,
  type SubtitleSetting,
} from "./languages";
import { defaultLocale, isLocale, type Locale } from "./locales";
import {
  AUDIO_BITRATES,
  AUDIO_FORMATS,
  DEFAULT_FILENAME_STYLE,
  DEFAULT_LOCAL_PROCESSING,
  DEFAULT_SUBTITLE_LANG,
  DEFAULT_VIDEO_CODEC,
  DEFAULT_VIDEO_CONTAINER,
  FILENAME_STYLES,
  LOCAL_PROCESSING_MODES,
  VIDEO_CODECS,
  VIDEO_CONTAINERS,
  VIDEO_QUALITIES,
  type AudioBitrate,
  type AudioFormat,
  type FilenameStyle,
  type LocalProcessingMode,
  type VideoCodec,
  type VideoContainer,
  type VideoQuality,
} from "./request";
import { SAVE_METHODS, type SaveMethod } from "./save";
import {
  DEFAULT_THEME,
  isThemeMode,
  type ThemeMode,
} from "./theme";

export const SETTINGS_VERSION = 6;
export const SETTINGS_STORAGE_KEY = "mille-morales.settings";
export const ACCESS_KEY_MAX_LENGTH = 256;
export const INSTANCE_URL_MAX_LENGTH = 300;

export interface Settings {
  version: number;
  theme: ThemeMode;
  language: Locale;
  accessibility: {
    reduceMotion: boolean;
    reduceTransparency: boolean;
    haptics: boolean;
    autoOpenQueue: boolean;
  };
  video: {
    quality: VideoQuality;
    codec: VideoCodec;
    container: VideoContainer;
    allowH265: boolean;
    convertGif: boolean;
  };
  audio: {
    format: AudioFormat;
    bitrate: AudioBitrate;
    betterAudio: boolean;
  };
  metadata: {
    enabled: boolean;
  };
  save: {
    method: SaveMethod;
    alwaysProxy: boolean;
  };
  filename: {
    style: FilenameStyle;
  };
  subtitles: {
    lang: SubtitleSetting;
  };
  processing: {
    localProcessing: LocalProcessingMode;
  };
  advanced: {
    customInstance: boolean;
    instanceUrl: string;
    useAccessKey: boolean;
    accessKey: string;
  };
}

export type SettingsUpdate = {
  theme?: ThemeMode;
  language?: Locale;
  accessibility?: Partial<Settings["accessibility"]>;
  video?: Partial<Settings["video"]>;
  audio?: Partial<Settings["audio"]>;
  metadata?: Partial<Settings["metadata"]>;
  save?: Partial<Settings["save"]>;
  filename?: Partial<Settings["filename"]>;
  subtitles?: Partial<Settings["subtitles"]>;
  processing?: Partial<Settings["processing"]>;
  advanced?: Partial<Settings["advanced"]>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function pickFromList<T extends string>(
  value: unknown,
  list: readonly T[],
  fallback: T,
): T {
  return list.includes(value as T) ? (value as T) : fallback;
}

function pickLocale(value: unknown, fallback: Locale): Locale {
  return typeof value === "string" && isLocale(value) ? value : fallback;
}

function pickSubtitleLang(
  value: unknown,
  fallback: SubtitleSetting,
): SubtitleSetting {
  return isSubtitleLang(value) ? value : fallback;
}

function pickText(value: unknown, fallback: string, max: number): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, max);
}

export function defaultSettings(locale: Locale = defaultLocale): Settings {
  return {
    version: SETTINGS_VERSION,
    theme: DEFAULT_THEME,
    language: locale,
    accessibility: {
      reduceMotion: false,
      reduceTransparency: false,
      haptics: true,
      autoOpenQueue: false,
    },
    video: {
      quality: "1080",
      codec: DEFAULT_VIDEO_CODEC,
      container: DEFAULT_VIDEO_CONTAINER,
      allowH265: false,
      convertGif: true,
    },
    audio: {
      format: "mp3",
      bitrate: "128",
      betterAudio: false,
    },
    metadata: {
      enabled: true,
    },
    save: {
      method: "download",
      alwaysProxy: false,
    },
    filename: {
      style: DEFAULT_FILENAME_STYLE,
    },
    subtitles: {
      lang: DEFAULT_SUBTITLE_LANG,
    },
    processing: {
      localProcessing: DEFAULT_LOCAL_PROCESSING,
    },
    advanced: {
      customInstance: false,
      instanceUrl: "",
      useAccessKey: false,
      accessKey: "",
    },
  };
}

export function normalizeSettings(value: unknown, locale: Locale): Settings {
  const fallback = defaultSettings(locale);

  if (!isRecord(value)) return fallback;

  if (
    typeof value.version === "number" &&
    value.version > SETTINGS_VERSION
  ) {
    return fallback;
  }

  const accessibility = isRecord(value.accessibility) ? value.accessibility : {};
  const video = isRecord(value.video) ? value.video : {};
  const audio = isRecord(value.audio) ? value.audio : {};
  const metadata = isRecord(value.metadata) ? value.metadata : null;
  const save = isRecord(value.save) ? value.save : {};
  const privacy = isRecord(value.privacy) ? value.privacy : {};
  const filename = isRecord(value.filename) ? value.filename : {};
  const subtitles = isRecord(value.subtitles) ? value.subtitles : {};
  const processing = isRecord(value.processing) ? value.processing : {};
  const advanced = isRecord(value.advanced) ? value.advanced : {};

  const legacyMetadata =
    typeof value.metadata === "boolean"
      ? value.metadata
      : typeof value.disableMetadata === "boolean"
        ? !value.disableMetadata
        : fallback.metadata.enabled;

  return {
    version: SETTINGS_VERSION,
    theme: isThemeMode(value.theme) ? value.theme : fallback.theme,
    language: pickLocale(value.language, locale),
    accessibility: {
      reduceMotion: pickBoolean(
        accessibility.reduceMotion ?? value.reduceMotion,
        fallback.accessibility.reduceMotion,
      ),
      reduceTransparency: pickBoolean(
        accessibility.reduceTransparency ?? value.reduceTransparency,
        fallback.accessibility.reduceTransparency,
      ),
      haptics: pickBoolean(
        accessibility.haptics,
        fallback.accessibility.haptics,
      ),
      autoOpenQueue: pickBoolean(
        accessibility.autoOpenQueue,
        fallback.accessibility.autoOpenQueue,
      ),
    },
    video: {
      quality: pickFromList(
        video.quality ?? value.quality,
        VIDEO_QUALITIES,
        fallback.video.quality,
      ),
      codec: pickFromList(
        video.codec,
        VIDEO_CODECS,
        fallback.video.codec,
      ),
      container: pickFromList(
        video.container,
        VIDEO_CONTAINERS,
        fallback.video.container,
      ),
      allowH265: pickBoolean(video.allowH265, fallback.video.allowH265),
      convertGif: pickBoolean(video.convertGif, fallback.video.convertGif),
    },
    audio: {
      format: pickFromList(
        audio.format ?? value.format,
        AUDIO_FORMATS,
        fallback.audio.format,
      ),
      bitrate: pickFromList(
        audio.bitrate ?? value.bitrate,
        AUDIO_BITRATES,
        fallback.audio.bitrate,
      ),
      betterAudio: pickBoolean(
        audio.betterAudio,
        fallback.audio.betterAudio,
      ),
    },
    metadata: {
      enabled: pickBoolean(
        metadata?.enabled ?? legacyMetadata,
        fallback.metadata.enabled,
      ),
    },
    save: {
      method: pickFromList(
        save.method ?? value.savingMethod,
        SAVE_METHODS,
        fallback.save.method,
      ),
      alwaysProxy: pickBoolean(
        save.alwaysProxy ?? privacy.alwaysProxy ?? value.alwaysProxy,
        fallback.save.alwaysProxy,
      ),
    },
    filename: {
      style: pickFromList(
        filename.style ?? value.filenameStyle,
        FILENAME_STYLES,
        fallback.filename.style,
      ),
    },
    subtitles: {
      lang: pickSubtitleLang(
        subtitles.lang ?? value.subtitleLang,
        fallback.subtitles.lang,
      ),
    },
    processing: {
      localProcessing: pickFromList(
        processing.localProcessing ?? value.localProcessing,
        LOCAL_PROCESSING_MODES,
        fallback.processing.localProcessing,
      ),
    },
    advanced: {
      customInstance: pickBoolean(
        advanced.customInstance,
        fallback.advanced.customInstance,
      ),
      instanceUrl: pickText(
        advanced.instanceUrl,
        fallback.advanced.instanceUrl,
        INSTANCE_URL_MAX_LENGTH,
      ),
      useAccessKey: pickBoolean(
        advanced.useAccessKey,
        fallback.advanced.useAccessKey,
      ),
      accessKey: pickText(
        advanced.accessKey,
        fallback.advanced.accessKey,
        ACCESS_KEY_MAX_LENGTH,
      ),
    },
  };
}

export function parseSettings(raw: string | null, locale: Locale): Settings {
  if (!raw) return defaultSettings(locale);

  try {
    return normalizeSettings(JSON.parse(raw), locale);
  } catch {
    return defaultSettings(locale);
  }
}

export function serializeSettings(settings: Settings): string {
  return JSON.stringify(settings);
}

export function mergeSettings(
  current: Settings,
  patch: SettingsUpdate,
  locale: Locale,
): Settings {
  return normalizeSettings(
    {
      ...current,
      ...patch,
      accessibility: {
        ...current.accessibility,
        ...patch.accessibility,
      },
      video: {
        ...current.video,
        ...patch.video,
      },
      audio: {
        ...current.audio,
        ...patch.audio,
      },
      metadata: {
        ...current.metadata,
        ...patch.metadata,
      },
      save: {
        ...current.save,
        ...patch.save,
      },
      filename: {
        ...current.filename,
        ...patch.filename,
      },
      subtitles: {
        ...current.subtitles,
        ...patch.subtitles,
      },
      processing: {
        ...current.processing,
        ...patch.processing,
      },
      advanced: {
        ...current.advanced,
        ...patch.advanced,
      },
    },
    locale,
  );
}

export function settingsEqual(left: Settings, right: Settings): boolean {
  return serializeSettings(left) === serializeSettings(right);
}
