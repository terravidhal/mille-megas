import { describe, expect, it } from "vitest";

import {
  buildServiceWorker,
  serviceWorkerCachePrefix,
} from "@/lib/service-worker";

describe("service worker builder", () => {
  const script = buildServiceWorker("2026.12.14");

  it("embeds the build version in the cache names", () => {
    expect(script).toContain('const VERSION = "2026.12.14";');
    expect(script).toContain(
      `const CACHE_PREFIX = "${serviceWorkerCachePrefix("2026.12.14")}";`,
    );
    expect(script).toContain('const PAGE_CACHE = CACHE_PREFIX + "-pages";');
    expect(script).toContain('const STATIC_CACHE = CACHE_PREFIX + "-static";');
  });

  it("caches the shell and static files", () => {
    expect(script).toContain('"/fr"');
    expect(script).toContain('"/en"');
    expect(script).toContain('"/_next/static/"');
    expect(script).toContain('"/brand/"');
    expect(script).toContain("/manifest.webmanifest");
  });

  it("waits for the page before activating an update", () => {
    expect(script).toContain("SW_UPDATE_AVAILABLE");
    expect(script).toContain("SW_SKIP_WAITING");
    expect(script).toContain("self.skipWaiting()");
    expect(script).not.toContain('addEventListener("install", function (event) {\n  self.skipWaiting');
  });

  it("cleans old caches when the new worker activates", () => {
    expect(script).toContain("caches.delete(key)");
    expect(script).toContain("self.clients.claim()");
  });

  it("falls back to a cached shell when navigation fails", () => {
    expect(script).toContain('path.startsWith("/en") ? "/en" : "/fr"');
    expect(script).toContain("Hors ligne");
  });

  it("never caches the API or the worker itself", () => {
    expect(script).toContain('url.pathname === "/sw.js"');
    expect(script).toContain('url.pathname.startsWith("/api/")');
  });

  it("sanitizes the version used in cache names", () => {
    expect(serviceWorkerCachePrefix("a/b c")).toBe("mille-megas-a-b-c");
    expect(serviceWorkerCachePrefix("")).toBe("mille-megas-dev");
  });
});
