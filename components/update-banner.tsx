"use client";

import { useEffect, useState } from "react";

import type { Messages } from "@/lib/messages";
import { SERVICE_WORKER_UPDATE_EVENT, isNewBuild } from "@/lib/version";

const DISMISS_KEY = "mille-megas.update-dismissed";
const CHECK_INTERVAL_MS = 5 * 60_000;
const TIMEOUT_MS = 4_000;
const SERVICE_WORKER_VERSION = "service-worker";

export function UpdateBanner({ messages }: { messages: Messages }) {
  const [version, setVersion] = useState<string | null>(null);
  const [serviceWorkerUpdate, setServiceWorkerUpdate] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.sessionStorage.getItem(DISMISS_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let active = true;

    async function check() {
      try {
        const response = await fetch("/api/version", {
          headers: { Accept: "application/json" },
          cache: "no-store",
          credentials: "omit",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) return;

        const data: unknown = await response.json();
        const candidate =
          typeof data === "object" &&
          data !== null &&
          typeof (data as { version?: unknown }).version === "string"
            ? (data as { version: string }).version.trim()
            : null;

        if (active && candidate !== null && isNewBuild(candidate)) {
          setVersion(candidate);
        }
      } catch {
        // Offline or aborted: keep the current page as is.
      }
    }

    void check();
    const timer = window.setInterval(() => void check(), CHECK_INTERVAL_MS);
    const onFocus = () => void check();
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    const onServiceWorkerUpdate = () => setServiceWorkerUpdate(true);
    window.addEventListener(
      SERVICE_WORKER_UPDATE_EVENT,
      onServiceWorkerUpdate,
    );
    return () =>
      window.removeEventListener(
        SERVICE_WORKER_UPDATE_EVENT,
        onServiceWorkerUpdate,
      );
  }, []);

  const availableVersion =
    version ?? (serviceWorkerUpdate ? SERVICE_WORKER_VERSION : null);

  if (!availableVersion || dismissed === availableVersion) return null;

  function dismiss() {
    if (!availableVersion) return;
    try {
      window.sessionStorage.setItem(DISMISS_KEY, availableVersion);
    } catch {
      // Storage can be unavailable; hiding for this page is enough.
    }
    setDismissed(availableVersion);
  }

  async function reload() {
    if (serviceWorkerUpdate && "serviceWorker" in navigator) {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration?.waiting) {
          registration.waiting.postMessage({ type: "SW_SKIP_WAITING" });
          await new Promise<void>((resolve) => {
            const timer = window.setTimeout(resolve, 1_500);
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => {
                window.clearTimeout(timer);
                resolve();
              },
              { once: true },
            );
          });
        }
      } catch {
        // Fall through to a normal reload.
      }
    }

    window.location.reload();
  }

  return (
    <div className="w-full px-4 pt-4 sm:px-8">
      <aside
        role="status"
        aria-live="polite"
        data-testid="update-banner"
        className="mx-auto flex w-full max-w-3xl flex-col gap-3 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="font-sans font-bold text-base text-foreground">
            {messages.update.title}
          </p>
          <p className="mt-1 font-sans font-semibold text-sm leading-6 text-muted-foreground">
            {messages.update.message}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex h-9 items-center justify-center rounded-md bg-foreground px-3 font-sans font-bold text-sm text-background transition-colors hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {messages.update.reload}
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex h-9 items-center justify-center rounded-md border border-border px-3 font-sans font-bold text-sm text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {messages.update.dismiss}
          </button>
        </div>
      </aside>
    </div>
  );
}
