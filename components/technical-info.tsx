"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { getApiBaseUrl } from "@/lib/api";
import { AnimatedIcon, CopyIcon } from "./icons";
import { customInstanceFromSettings } from "@/lib/instance";
import { supportsHaptics } from "@/lib/haptics";
import type { Locale } from "@/lib/locales";
import type { Messages } from "@/lib/messages";
import { browserCapabilities } from "@/lib/save";
import { settingsToJson } from "@/lib/settings-data";
import { BUILD_VERSION } from "@/lib/version";
import { useSettings } from "./settings-provider";

interface BrowserSnapshot {
  userAgent: string;
  language: string;
  languages: string;
  platform: string;
  screen: string;
  online: boolean;
  haptics: boolean;
  localStorage: boolean;
  cacheStorage: boolean;
  share: boolean;
  copy: boolean;
  download: boolean;
  isIOS: boolean;
  isStandalone: boolean;
}

function storageAvailable(): boolean {
  try {
    window.localStorage.setItem("mille-megas.test", "1");
    window.localStorage.removeItem("mille-megas.test");
    return true;
  } catch {
    return false;
  }
}

function collectBrowser(): BrowserSnapshot {
  const nav = navigator;
  const capabilities = browserCapabilities();
  return {
    userAgent: nav.userAgent,
    language: nav.language,
    languages: (nav.languages ?? []).join(", "),
    platform: nav.platform || "—",
    screen: `${window.screen.width} × ${window.screen.height} @ ${window.devicePixelRatio}`,
    online: nav.onLine,
    haptics: supportsHaptics(),
    localStorage: storageAvailable(),
    cacheStorage: typeof caches !== "undefined",
    share: capabilities.share,
    copy: capabilities.copy,
    download: true,
    isIOS: capabilities.isIOS,
    isStandalone: capabilities.isStandalone,
  };
}

let cachedBrowser: BrowserSnapshot | null = null;

function getBrowserSnapshot(): BrowserSnapshot | null {
  if (typeof window === "undefined") return null;
  cachedBrowser ??= collectBrowser();
  return cachedBrowser;
}

function getServerBrowserSnapshot(): BrowserSnapshot | null {
  return null;
}

const subscribeBrowser = () => () => {};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border py-2.5 last:border-b-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="font-sans font-bold text-sm text-muted-foreground">
        {label}
      </dt>
      <dd className="min-w-0 break-all font-sans font-semibold text-base text-foreground sm:text-right">
        {value}
      </dd>
    </div>
  );
}

function CopyButton({
  text,
  messages,
}: {
  text: string;
  messages: Messages;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      window.setTimeout(() => setState("idle"), 1600);
    } catch {
      setState("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 font-sans font-bold text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <AnimatedIcon animateOnHover animation="hover">
        <CopyIcon className="size-4" />
      </AnimatedIcon>
      {state === "copied"
        ? messages.technical.copied
        : state === "failed"
          ? messages.technical.copyFailed
          : messages.technical.copyAction}
    </button>
  );
}

export function TechnicalInfo({
  locale,
  messages,
}: {
  locale: Locale;
  messages: Messages;
}) {
  const { settings } = useSettings();
  const browser = useSyncExternalStore(
    subscribeBrowser,
    getBrowserSnapshot,
    getServerBrowserSnapshot,
  );
  const [serverVersion, setServerVersion] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/version", {
      headers: { Accept: "application/json" },
      cache: "no-store",
      credentials: "omit",
      signal: AbortSignal.timeout(4000),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (!active) return;
        const version =
          typeof data === "object" &&
          data !== null &&
          typeof (data as { version?: unknown }).version === "string"
            ? (data as { version: string }).version
            : null;
        setServerVersion(version);
      })
      .catch(() => {
        if (active) setServerVersion(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const direct = customInstanceFromSettings(settings);
  const apiBase = direct?.baseUrl ?? getApiBaseUrl();
  const apiMode = direct
    ? messages.technical.apiModeCustom
    : messages.technical.apiModeProxy;
  const apiKey = direct?.apiKey
    ? messages.technical.apiKeyOn
    : messages.technical.apiKeyOff;

  const yes = messages.technical.yes;
  const no = messages.technical.no;
  const settingsJson = settingsToJson({
    ...settings,
    advanced: {
      ...settings.advanced,
      accessKey: settings.advanced.accessKey ? "***" : "",
    },
  });

  return (
    <div className="w-full" data-testid="technical-page">
      <p className="font-sans font-bold text-sm text-muted-foreground">
        {messages.header.beta}
      </p>
      <h1 className="mt-2 font-display text-4xl font-extrabold leading-none tracking-tight text-foreground">
        {messages.technical.title}
      </h1>
      <p className="mt-3 max-w-2xl font-sans font-semibold text-base leading-6 text-muted-foreground">
        {messages.technical.intro}
      </p>

      <section aria-labelledby="technical-version" className="mt-8">
        <h2
          id="technical-version"
          className="font-sans font-bold text-base text-foreground"
        >
          {messages.technical.versionTitle}
        </h2>
        <dl className="mt-2 rounded-xl border border-border px-4 py-2">
          <Row
            label={messages.technical.appVersion}
            value={BUILD_VERSION}
          />
          <Row
            label={messages.technical.serverVersion}
            value={serverVersion ?? messages.technical.unknown}
          />
        </dl>
      </section>

      <section aria-labelledby="technical-api" className="mt-6">
        <h2 id="technical-api" className="font-sans font-extrabold text-lg text-foreground">
          {messages.technical.apiTitle}
        </h2>
        <dl className="mt-2 rounded-xl border border-border px-4 py-2">
          <Row label={messages.technical.apiMode} value={apiMode} />
          <Row label={messages.technical.apiBase} value={apiBase} />
          <Row label={messages.technical.apiKey} value={apiKey} />
        </dl>
      </section>

      <section aria-labelledby="technical-browser" className="mt-6">
        <h2
          id="technical-browser"
          className="font-sans font-bold text-base text-foreground"
        >
          {messages.technical.browserTitle}
        </h2>
        <dl className="mt-2 rounded-xl border border-border px-4 py-2">
          <Row
            label={messages.technical.userAgent}
            value={browser?.userAgent ?? "—"}
          />
          <Row
            label={messages.technical.language}
            value={browser ? `${browser.language} (${locale})` : "—"}
          />
          <Row
            label={messages.technical.languages}
            value={browser?.languages || "—"}
          />
          <Row
            label={messages.technical.platform}
            value={browser?.platform ?? "—"}
          />
          <Row
            label={messages.technical.screen}
            value={browser?.screen ?? "—"}
          />
          <Row
            label={messages.technical.online}
            value={browser ? (browser.online ? yes : no) : "—"}
          />
        </dl>
      </section>

      <section aria-labelledby="technical-capabilities" className="mt-6">
        <h2
          id="technical-capabilities"
          className="font-sans font-bold text-base text-foreground"
        >
          {messages.technical.capabilitiesTitle}
        </h2>
        <dl className="mt-2 rounded-xl border border-border px-4 py-2">
          <Row
            label={messages.technical.share}
            value={browser ? (browser.share ? yes : no) : "—"}
          />
          <Row
            label={messages.technical.copy}
            value={browser ? (browser.copy ? yes : no) : "—"}
          />
          <Row
            label={messages.technical.download}
            value={browser ? (browser.download ? yes : no) : "—"}
          />
          <Row
            label={messages.technical.haptics}
            value={browser ? (browser.haptics ? yes : no) : "—"}
          />
          <Row
            label={messages.technical.storage}
            value={browser ? (browser.localStorage ? yes : no) : "—"}
          />
          <Row
            label={messages.technical.standalone}
            value={browser ? (browser.isStandalone ? yes : no) : "—"}
          />
        </dl>
      </section>

      <section aria-labelledby="technical-settings" className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="technical-settings"
            className="font-sans font-bold text-base text-foreground"
          >
            {messages.technical.settingsTitle}
          </h2>
          <CopyButton text={settingsJson} messages={messages} />
        </div>
        <p className="mt-2 font-sans font-semibold text-sm leading-6 text-muted-foreground">
          {messages.technical.settingsHint}
        </p>
        <pre className="mt-2 overflow-x-auto rounded-xl border border-border bg-card px-4 py-3 font-mono font-normal text-xs leading-5 text-foreground">
          {settingsJson}
        </pre>
      </section>
    </div>
  );
}
