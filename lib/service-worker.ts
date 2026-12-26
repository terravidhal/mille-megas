const OFFLINE_HTML = [
  "<!doctype html>",
  '<html lang="fr">',
  "<head>",
  '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  "<title>Hors ligne — Mille Mégas</title>",
  "<style>",
  "html{color-scheme:light}",
  "html.dark{color-scheme:dark}",
  "body{margin:0;background:#ffffff;color:#17171a;font-family:ui-sans-serif,system-ui,sans-serif}",
  "html.dark body{background:#0a0a0b;color:#f5f5f6}",
  "main{max-width:32rem;margin:0 auto;padding:3rem 1.25rem}",
  "h1{font-size:2rem;margin:0 0 1rem}",
  "p{line-height:1.6;color:#5f5f69}",
  "html.dark p{color:#9c9ca6}",
  "a{color:#17171a}",
  "html.dark a{color:#f5f5f6}",
  "</style>",
  "</head>",
  "<body>",
  "<script>",
  "(function(){try{var s=localStorage.getItem('mille-morales.settings');var t='dark';if(s){var v=JSON.parse(s);if(v&&(v.theme==='light'||v.theme==='dark'||v.theme==='auto')){t=v.theme;}}var d=t==='dark'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.className=d?'dark':'light';}catch(e){}})();",
  "</script>",
  "<main>",
  "<h1>Hors ligne</h1>",
  "<p>Cette page n'est pas encore disponible sans connexion. Les pages déjà ouvertes restent accessibles.</p>",
  '<p><a href="/fr">Accueil</a> · <a href="/en">Home</a></p>',
  "</main>",
  "</body>",
  "</html>",
].join("");

function safeVersion(version: string): string {
  return version.replace(/[^a-zA-Z0-9._-]/g, "-") || "dev";
}

export function serviceWorkerCachePrefix(version: string): string {
  return `mille-megas-${safeVersion(version)}`;
}

// The service worker is generated per build so its bytes change with
// NEXT_PUBLIC_BUILD_VERSION. It caches the app shell, serves static files from
// cache, cleans old caches on activation and never activates a waiting update
// until the page asks for it.
export function buildServiceWorker(version: string): string {
  const prefix = serviceWorkerCachePrefix(version);

  return `/* Mille Mégas service worker — generated per build. */
const VERSION = ${JSON.stringify(version)};
const CACHE_PREFIX = ${JSON.stringify(prefix)};
const STATIC_CACHE = CACHE_PREFIX + "-static";
const PAGE_CACHE = CACHE_PREFIX + "-pages";
const STATIC_PREFIXES = ["/_next/static/", "/brand/"];
const PRECACHE = [
  "/fr",
  "/en",
  "/manifest.webmanifest",
  "/brand/mm-favicon-v3n.svg",
  "/brand/mm-icon-192-v3n.png",
  "/brand/mm-icon-512-v3n.png",
  "/brand/mm-icon-maskable-192-v3n.png",
  "/brand/mm-icon-maskable-512-v3n.png"
];
const OFFLINE_HTML = ${JSON.stringify(OFFLINE_HTML)};

function notifyClients(type) {
  return self.clients
    .matchAll({ includeUncontrolled: true, type: "window" })
    .then(function (clients) {
      clients.forEach(function (client) {
        client.postMessage({ type: type, version: VERSION });
      });
    });
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    (async function () {
      const cache = await caches.open(PAGE_CACHE);
      await Promise.all(
        PRECACHE.map(async function (url) {
          try {
            await cache.add(url);
          } catch (error) {
            // A single missing asset must not cancel the whole install.
          }
        })
      );
      // A waiting worker tells open pages that an update is ready. The page
      // ignores this on the very first install, when it has no controller.
      await notifyClients("SW_UPDATE_AVAILABLE");
    })()
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    (async function () {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(function (key) {
            return (
              key.startsWith(CACHE_PREFIX) &&
              key !== STATIC_CACHE &&
              key !== PAGE_CACHE
            );
          })
          .map(function (key) {
            return caches.delete(key);
          })
      );
      await self.clients.claim();
      await notifyClients("SW_ACTIVATED");
    })()
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SW_SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;

    const path = new URL(request.url).pathname;
    const shell = await cache.match(path.startsWith("/en") ? "/en" : "/fr");
    if (shell) return shell;

    return new Response(OFFLINE_HTML, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  }
}

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
    return;
  }

  const isStatic =
    url.pathname === "/manifest.webmanifest" ||
    STATIC_PREFIXES.some(function (prefix) {
      return url.pathname.startsWith(prefix);
    });

  if (isStatic) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  }
});
`;
}
