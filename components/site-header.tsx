import Link from "next/link";

import type { Locale } from "@/lib/locales";
import type { Messages } from "@/lib/messages";
import { TopNav } from "./app-nav";
import { LanguageSwitch } from "./language-switch";
import { QueueButton } from "./queue-button";
import { Wordmark } from "./wordmark";

export function SiteHeader({
  locale,
  messages,
  path = "",
}: {
  locale: Locale;
  messages: Messages;
  path?: string;
}) {
  return (
    <header className="relative z-30 h-16 shrink-0 border-b border-border md:h-[72px]">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-8 px-4 sm:px-8">
        <Link
          href={`/${locale}`}
          aria-label={messages.header.homeLabel}
          className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <Wordmark locale={locale} />
        </Link>
        <TopNav locale={locale} messages={messages} path={path} />
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <LanguageSwitch
            locale={locale}
            path={path}
            label={messages.header.languageLabel}
          />
          <QueueButton messages={messages} />
        </div>
      </div>
    </header>
  );
}
