"use client";

import { useEffect } from "react";

import { locales, type Locale } from "@/lib/locales";
import { useSettings } from "./settings-provider";

const shortLabels: Record<Locale, string> = {
  fr: "FR",
  en: "EN",
};

export function LanguageSwitch({
  locale,
  path = "",
  label,
}: {
  locale: Locale;
  path?: string;
  label: string;
}) {
  const { settings, update } = useSettings();

  // The URL owns the language. Persist it after the navigation instead of
  // updating the store inside the click, so the link never races hydration.
  useEffect(() => {
    if (settings.language !== locale) update({ language: locale });
  }, [locale, settings.language, update]);

  return (
    <nav
      aria-label={label}
      className="inline-flex items-center rounded-md border border-border p-0.5"
    >
      {locales.map((value) => {
        const active = value === locale;
        return (
          <a
            key={value}
            href={`/${value}${path}`}
            hrefLang={value}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "rounded px-2 py-1 font-sans font-bold text-sm text-primary-foreground bg-primary"
                : "rounded px-2 py-1 font-sans font-bold text-sm text-muted-foreground transition-colors hover:text-foreground"
            }
          >
            {shortLabels[value]}
          </a>
        );
      })}
    </nav>
  );
}
