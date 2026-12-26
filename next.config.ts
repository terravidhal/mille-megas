import type { NextConfig } from "next";

const DEFAULT_API_URL = "https://millemorales-api.terravidhal.me";
const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

function apiOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  try {
    return new URL(configured || DEFAULT_API_URL).origin;
  } catch {
    return DEFAULT_API_URL;
  }
}

function contentSecurityPolicy(): string {
  const isDev = process.env.NODE_ENV === "development";

  return [
    "default-src 'self'",
    // Next.js injects inline bootstrap scripts; Turnstile loads its widget code
    // from challenges.cloudflare.com. Development React needs eval.
    // wasm-unsafe-eval lets the self-hosted FFmpeg worker compile its module in
    // place, without allowing JavaScript eval.
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' ${TURNSTILE_ORIGIN}${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // The Advanced settings let a visitor point requests at their own cobalt
    // instance, so the browser must be able to reach an arbitrary http(s) host.
    // blob: is needed to read back a locally assembled file before saving it.
    `connect-src 'self' blob: ${apiOrigin()} ${TURNSTILE_ORIGIN} https: http:${isDev ? " ws: wss:" : ""}`,
    // The several-links tool starts each file in its own hidden frame.
    `frame-src ${TURNSTILE_ORIGIN} ${apiOrigin()}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    isDev ? "" : "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ");
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  devIndicators: false,
  async redirects() {
    // Former name: every page of the old address moves permanently to the new one.
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "millemorales.terravidhal.me" }],
        destination: "https://millemegas.terravidhal.me/:path*",
        permanent: true,
      },
      // Former address of the repair page.
      {
        source: "/:locale(fr|en)/remux",
        destination: "/:locale/reparer",
        permanent: true,
      },
    ];
  },
  async headers() {
    const headers =
      process.env.SITE_INDEXABLE === "1"
        ? securityHeaders
        : [
            ...securityHeaders,
            { key: "X-Robots-Tag", value: "noindex, nofollow" },
          ];

    return [{ source: "/:path*", headers }];
  },
};

export default nextConfig;
