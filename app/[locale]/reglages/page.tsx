import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { SettingsPanel } from "@/components/settings-panel";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isLocale, locales } from "@/lib/locales";
import { getMessages } from "@/lib/messages";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};

  return {
    title:
      locale === "fr"
        ? "Réglages — Mille Mégas"
        : "Settings — Mille Megas",
    description:
      locale === "fr"
        ? "Réglez la langue, l'accessibilité, la vidéo, l'audio et les métadonnées de Mille Mégas sur cet appareil."
        : "Set the language, accessibility, video, audio and metadata preferences of Mille Megas on this device.",
    robots: { index: false, follow: false },
  };
}

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const messages = getMessages(locale);

  return (
    <AppShell locale={locale} messages={messages} path="/reglages">
      <SiteHeader locale={locale} messages={messages} path="/reglages" />

      <main
        id="main-content"
        tabIndex={-1}
        className="w-full flex-1 px-4 pb-12 pt-6 sm:px-8 md:pt-10"
      >
        <div className="mx-auto w-full max-w-4xl">
          <SettingsPanel locale={locale} messages={messages} />
        </div>
      </main>

      <SiteFooter locale={locale} messages={messages} />
    </AppShell>
  );
}
