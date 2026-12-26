import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { FetchTool } from "@/components/fetch-tool";
import { PlatformsMenu } from "@/components/platforms-menu";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isLocale } from "@/lib/locales";
import { getMessages } from "@/lib/messages";

const featured = [
  "tiktok",
  "instagram",
  "facebook",
  "twitter",
  "reddit",
  "pinterest",
  "soundcloud",
  "vimeo",
] as const;

export function generateStaticParams() {
  return [{ locale: "fr" }, { locale: "en" }];
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const messages = getMessages(locale);

  return (
    <AppShell locale={locale} messages={messages} path="">
      <SiteHeader locale={locale} messages={messages} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-8 sm:px-8 md:py-14"
      >
        <FetchTool
          locale={locale}
          messages={messages}
          intro={
            <div className="mb-7">
              <h1 className="text-balance font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
                {messages.hero.title}
              </h1>
              <p className="mt-4 max-w-[34rem] font-sans text-base leading-7 text-muted-foreground">
                {messages.hero.subtitle}
              </p>
            </div>
          }
        >
          <div className="border-t border-border pt-4">
            <p className="font-sans font-semibold text-sm leading-6 text-muted-foreground">
              {featured
                .map((service) => messages.services.names[service])
                .join(" · ")}
            </p>
            <PlatformsMenu messages={messages} />
          </div>
        </FetchTool>
      </main>

      <SiteFooter locale={locale} messages={messages} />
    </AppShell>
  );
}
