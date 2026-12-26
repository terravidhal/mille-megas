"use client";

import { useEffect } from "react";

import {
  BUILD_VERSION,
  SERVICE_WORKER_UPDATE_EVENT,
} from "@/lib/version";

// Registers the generated service worker and turns a waiting update into a
// window event. The first install is ignored: there is no previous version to
// announce, and claiming the page is the normal startup path.
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    let announced = false;
    // The worker claims the page during its first install, so the controller
    // must be read before registering: later it no longer tells the two apart.
    const hadController = Boolean(navigator.serviceWorker.controller);

    function announce(version?: unknown) {
      // The first install has no controller yet, so it is not an update. A
      // later deployment while this tab stays open is controlled and shows
      // the banner.
      if (!hadController || announced) return;
      announced = true;
      window.dispatchEvent(
        new CustomEvent(SERVICE_WORKER_UPDATE_EVENT, {
          detail: typeof version === "string" ? version : BUILD_VERSION,
        }),
      );
    }

    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: string; version?: string } | null;
      if (data?.type === "SW_UPDATE_AVAILABLE") {
        announce(data.version);
      }
    }

    navigator.serviceWorker.addEventListener("message", onMessage);

    const url = `/sw.js?v=${encodeURIComponent(BUILD_VERSION)}`;
    navigator.serviceWorker
      .register(url, { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed") announce();
          });
        });
      })
      .catch(() => {
        // Offline or unsupported: the rest of the site works without it.
      });

    return () => {
      navigator.serviceWorker.removeEventListener("message", onMessage);
    };
  }, []);

  return null;
}
