import Link from "next/link";

import type { Locale } from "@/lib/locales";
import type { Messages } from "@/lib/messages";
import { cn } from "@/lib/utils";
import {
  AnimatedIcon,
  DownloadIcon,
  InfoIcon,
  RepeatIcon,
  SettingsIcon,
  SparklesIcon,
  type IconComponent,
} from "./icons";

type NavItem = {
  key: keyof Messages["nav"];
  href: string;
  path: string;
  Icon: IconComponent;
};

function navItems(locale: Locale): NavItem[] {
  const base = `/${locale}`;
  return [
    { key: "save", href: base, path: "", Icon: DownloadIcon },
    { key: "repair", href: `${base}/reparer`, path: "/reparer", Icon: RepeatIcon },
    {
      key: "settings",
      href: `${base}/reglages`,
      path: "/reglages",
      Icon: SettingsIcon,
    },
    {
      key: "updates",
      href: `${base}/journal`,
      path: "/journal",
      Icon: SparklesIcon,
    },
    {
      key: "about",
      href: `${base}/a-propos`,
      path: "/a-propos",
      Icon: InfoIcon,
    },
  ];
}

function isActive(path: string, itemPath: string): boolean {
  if (itemPath === "") return path === "";
  return path === itemPath || path.startsWith(`${itemPath}/`);
}

/** Desktop navigation: words on one line, the current page marked by a bar. */
export function TopNav({
  locale,
  messages,
  path,
}: {
  locale: Locale;
  messages: Messages;
  path: string;
}) {
  return (
    <nav
      aria-label={messages.header.menuLabel}
      className="hidden h-full items-stretch gap-6 md:flex"
    >
      {navItems(locale).map(({ key, href, path: itemPath }) => {
        const active = isActive(path, itemPath);
        return (
          <Link
            key={key}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center border-y-[3px] border-transparent font-sans font-bold text-base transition-colors",
              active
                ? "border-b-primary text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {messages.nav[key]}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav({
  locale,
  messages,
  path,
}: {
  locale: Locale;
  messages: Messages;
  path: string;
}) {
  return (
    <nav
      aria-label={messages.header.menuLabel}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {navItems(locale).map(({ key, href, path: itemPath, Icon }) => {
        const active = isActive(path, itemPath);
        return (
          <Link
            key={key}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 py-2.5 font-sans font-bold text-[13px] leading-4 tracking-tight transition-colors",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            <AnimatedIcon
              animateOnHover
              animateOnTap
              animation="hover"
              className="inline-flex"
            >
              <Icon
                className={cn(
                  "size-5",
                  active ? "text-primary" : "text-current",
                )}
              />
            </AnimatedIcon>
            <span className="w-full text-center">
              {messages.nav[key]}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
