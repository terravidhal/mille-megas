export const locales = ["fr", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

export function isLocale(value: string | undefined): value is Locale {
  return value === "fr" || value === "en";
}

// Picks the first language the browser asks for that we support.
// Anything unknown falls back to French.
export function pickLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return defaultLocale;

  const requested = acceptLanguage
    .split(",")
    .map((part) => part.trim().split(";")[0]?.toLowerCase())
    .filter(Boolean);

  for (const language of requested) {
    if (language === "fr" || language.startsWith("fr-")) return "fr";
    if (language === "en" || language.startsWith("en-")) return "en";
  }

  return defaultLocale;
}
