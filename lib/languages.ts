import type { Locale } from "./locales";

// The subtitle languages documented by the pinned API (same list as dubbing).
// "none" disables subtitles and is handled separately by the UI.
export const SUBTITLE_LANGS = [
  "en",
  "es",
  "pt",
  "fr",
  "ru",
  "zh",
  "vi",
  "hi",
  "bn",
  "ja",
  "af",
  "am",
  "ar",
  "as",
  "az",
  "be",
  "bg",
  "bs",
  "ca",
  "cs",
  "da",
  "de",
  "el",
  "et",
  "eu",
  "fa",
  "fi",
  "fil",
  "gl",
  "gu",
  "hr",
  "hu",
  "hy",
  "id",
  "is",
  "it",
  "iw",
  "ka",
  "kk",
  "ko",
  "km",
  "kn",
  "ky",
  "lo",
  "lt",
  "lv",
  "mk",
  "ml",
  "mn",
  "mr",
  "ms",
  "my",
  "no",
  "ne",
  "nl",
  "or",
  "pa",
  "pl",
  "ro",
  "si",
  "sk",
  "sl",
  "sq",
  "sr",
  "sv",
  "sw",
  "ta",
  "te",
  "th",
  "tr",
  "uk",
  "ur",
  "uz",
  "zh-Hans",
  "zh-Hant",
  "zh-CN",
  "zh-HK",
  "zh-TW",
  "zu",
] as const;

export type SubtitleLang = (typeof SUBTITLE_LANGS)[number];
export type SubtitleSetting = "none" | SubtitleLang;

export const DEFAULT_SUBTITLE_LANG: SubtitleSetting = "none";

export function isSubtitleLang(value: unknown): value is SubtitleSetting {
  if (value === "none") return true;
  return (
    typeof value === "string" &&
    (SUBTITLE_LANGS as readonly string[]).includes(value)
  );
}

// Uses the browser's own language names so every code is shown in the site
// language. Falls back to the code when the runtime has no name for it.
export function subtitleLanguageLabel(
  code: SubtitleSetting,
  locale: Locale,
): string {
  if (code === "none") return code;

  try {
    const names = new Intl.DisplayNames([locale], { type: "language" });
    const name = names.of(code);
    return name ? `${name} (${code})` : code;
  } catch {
    return code;
  }
}
