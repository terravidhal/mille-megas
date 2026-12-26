// Services the pinned API can process and that stay open during the beta.
// YouTube stays closed for now and is listed separately so the
// supported-platforms panel can show it honestly as "soon".
export const BETA_SERVICES = [
  "bilibili",
  "bluesky",
  "dailymotion",
  "facebook",
  "instagram",
  "loom",
  "medal",
  "newgrounds",
  "okru",
  "pinterest",
  "reddit",
  "rutube",
  "snapchat",
  "soundcloud",
  "streamable",
  "tiktok",
  "tumblr",
  "twitch",
  "twitter",
  "vimeo",
  "vk",
] as const;

export type BetaService = (typeof BETA_SERVICES)[number];

export const CLOSED_SERVICES = ["youtube"] as const;
export type ClosedService = (typeof CLOSED_SERVICES)[number];

// Every platform shown in the top panel, in the same stable order as the
// reference layout. YouTube is displayed but refused before the API call
// during the beta.
export const SUPPORTED_SERVICES = [
  "bilibili",
  "bluesky",
  "dailymotion",
  "facebook",
  "instagram",
  "loom",
  "medal",
  "newgrounds",
  "okru",
  "pinterest",
  "reddit",
  "rutube",
  "snapchat",
  "soundcloud",
  "streamable",
  "tiktok",
  "tumblr",
  "twitch",
  "twitter",
  "vimeo",
  "vk",
  "youtube",
] as const;

export type SupportedService = (typeof SUPPORTED_SERVICES)[number];
export type ServiceSource = "api" | "static";

const CLOSED_SET = new Set<string>(CLOSED_SERVICES);

// These platforms are open, but often show a post only to signed-in people.
// Our server uses no account, so it only sees what is public.
const PUBLIC_ONLY_SET = new Set<string>([
  "instagram",
  "facebook",
  "reddit",
  "twitter",
]);

export function isPublicOnlyService(service: string | undefined): boolean {
  return PUBLIC_ONLY_SET.has(normalizeServiceName(service ?? ""));
}

export function isClosedService(service: string): service is ClosedService {
  return CLOSED_SET.has(service);
}

// The API reports a few services under different identifiers. We map them to
// our canonical names so the host checks, the display names and the grid all
// agree: "ok" is OK.ru, "twitch clips" is Twitch and "bsky" is Bluesky.
const SERVICE_ALIASES: Record<string, SupportedService> = {
  ok: "okru",
  "ok.ru": "okru",
  "twitch clips": "twitch",
  "twitch-clips": "twitch",
  bsky: "bluesky",
};

function normalizeServiceName(value: string): string {
  const name = value.trim().toLowerCase();
  return SERVICE_ALIASES[name] ?? name;
}

// Keeps the intersection between what the API reports and the services we open
// during the beta, in the stable BETA_SERVICES order. When the API answer is
// missing or lists no beta service, we fall back to the static beta list.
export function resolveOpenServices(
  services: readonly string[] | null | undefined,
): BetaService[] {
  if (!services || services.length === 0) return [...BETA_SERVICES];

  const available = new Set(
    services
      .filter((value): value is string => typeof value === "string")
      .map((value) => normalizeServiceName(value))
      .filter(Boolean),
  );

  const open = BETA_SERVICES.filter((service) => available.has(service));
  return open.length > 0 ? open : [...BETA_SERVICES];
}

// The panel always keeps the closed platforms visible, even when the API
// reports a smaller set. Open services follow the API answer when it is usable.
export function resolveSupportedServices(
  services: readonly string[] | null | undefined,
): SupportedService[] {
  const open = new Set<SupportedService>(resolveOpenServices(services));
  return SUPPORTED_SERVICES.filter(
    (service) => open.has(service) || isClosedService(service),
  );
}

const BETA_HOSTS: Record<BetaService, readonly string[]> = {
  bilibili: ["bilibili.com", "bilibili.tv", "b23.tv"],
  bluesky: ["bsky.app"],
  dailymotion: ["dailymotion.com", "dai.ly"],
  facebook: ["facebook.com", "fb.watch", "fb.com", "fb.me"],
  instagram: ["instagram.com", "instagr.am", "ddinstagram.com"],
  loom: ["loom.com"],
  medal: ["medal.tv"],
  newgrounds: ["newgrounds.com"],
  okru: ["ok.ru"],
  pinterest: ["pinterest.com", "pinterest.ca", "pin.it"],
  reddit: ["reddit.com", "redd.it"],
  rutube: ["rutube.ru"],
  snapchat: ["snapchat.com"],
  soundcloud: [
    "soundcloud.com",
    "soundcloud.app.goo.gl",
    "on.soundcloud.com",
  ],
  streamable: ["streamable.com"],
  tiktok: ["tiktok.com"],
  tumblr: ["tumblr.com"],
  twitch: ["twitch.tv"],
  twitter: ["twitter.com", "x.com", "t.co", "vxtwitter.com"],
  vimeo: ["vimeo.com"],
  vk: ["vk.com", "vkvideo.ru", "vk.ru"],
};

// Services the pinned API knows about but that stay closed during the beta.
const CLOSED_HOSTS: Record<ClosedService, readonly string[]> = {
  youtube: ["youtube.com", "youtu.be", "youtube-nocookie.com"],
};

const DISPLAY_NAMES: Record<string, string> = {
  youtube: "YouTube",
  bilibili: "Bilibili",
  bluesky: "Bluesky",
  dailymotion: "Dailymotion",
  facebook: "Facebook",
  instagram: "Instagram",
  loom: "Loom",
  medal: "Medal",
  newgrounds: "Newgrounds",
  okru: "OK",
  pinterest: "Pinterest",
  reddit: "Reddit",
  rutube: "Rutube",
  snapchat: "Snapchat",
  soundcloud: "SoundCloud",
  streamable: "Streamable",
  tiktok: "TikTok",
  tumblr: "Tumblr",
  twitch: "Twitch",
  twitter: "X (Twitter)",
  vimeo: "Vimeo",
  vk: "VK",
};

export type UrlAnalysis =
  | { kind: "empty" }
  | { kind: "invalid" }
  | { kind: "allowed"; service: BetaService; url: string }
  | { kind: "closed"; service: string; url: string }
  | { kind: "unsupported"; url: string };

export function displayService(service: string | undefined): string {
  if (!service) return "";
  const normalized = normalizeServiceName(service);
  const known = DISPLAY_NAMES[normalized];
  if (known) return known;
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function hostMatches(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

function normalizeInput(
  raw: string,
): { ok: true; url: string } | { ok: false; kind: "empty" | "invalid" } {
  const value = raw.trim();
  if (!value) return { ok: false, kind: "empty" };

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value);
  const candidate = hasScheme ? value : `https://${value}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, kind: "invalid" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, kind: "invalid" };
  }

  if (!parsed.hostname.includes(".")) {
    return { ok: false, kind: "invalid" };
  }

  return { ok: true, url: parsed.toString() };
}

export function analyzeUrl(raw: string): UrlAnalysis {
  const normalized = normalizeInput(raw);
  if (!normalized.ok) return { kind: normalized.kind };

  const host = new URL(normalized.url).hostname.toLowerCase();

  for (const service of BETA_SERVICES) {
    if (BETA_HOSTS[service].some((domain) => hostMatches(host, domain))) {
      return { kind: "allowed", service, url: normalized.url };
    }
  }

  for (const [service, domains] of Object.entries(CLOSED_HOSTS)) {
    if (domains.some((domain) => hostMatches(host, domain))) {
      return { kind: "closed", service, url: normalized.url };
    }
  }

  return { kind: "unsupported", url: normalized.url };
}
