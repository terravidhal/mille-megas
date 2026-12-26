import type { ReactNode } from "react";

import type { Locale } from "@/lib/locales";
import type { Messages } from "@/lib/messages";
import { MobileNav } from "./app-nav";
import { UpdateBanner } from "./update-banner";

export function AppShell({
  locale,
  messages,
  path,
  children,
}: {
  locale: Locale;
  messages: Messages;
  path: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <MobileNav locale={locale} messages={messages} path={path} />
      <div className="flex min-h-dvh flex-col pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0">
        <UpdateBanner messages={messages} />
        {children}
      </div>
    </div>
  );
}
