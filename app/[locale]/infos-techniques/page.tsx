import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TechnicalInfo } from "@/components/technical-info";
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
        ? "Infos techniques — Mille Mégas"
        : "Technical info — Mille Megas",
    description:
      locale === "fr"
        ? "Version, adresse de l'API, navigateur et réglages actifs de Mille Mégas sur cet appareil."
        : "Version, API address, browser and active Mille Megas settings on this device.",
    robots: { index: false, follow: false },
  };
}

export default async function TechnicalInfoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const messages = getMessages(locale);

  return (
    <AppShell locale={locale} messages={messages} path="/infos-techniques">
      <SiteHeader
        locale={locale}
        messages={messages}
        path="/infos-techniques"
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="w-full flex-1 px-4 pb-12 pt-6 sm:px-8 md:pt-10"
      >
        <div className="mx-auto w-full max-w-3xl">
          <TechnicalInfo locale={locale} messages={messages} />
        </div>
      </main>

      <SiteFooter locale={locale} messages={messages} />
    </AppShell>
  );
}
