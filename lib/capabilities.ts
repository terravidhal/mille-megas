import { BETA_SERVICES, type SupportedService } from "./services";

// Settings that the pinned API (commit b560379) only reads for specific
// services. Keeping the mapping in one place lets the UI hide a setting when
// no open service can use it, instead of showing a control that does nothing.
export type ServiceFeature =
  | "videoQuality"
  | "videoCodec"
  | "videoContainer"
  | "allowH265"
  | "convertGif"
  | "betterAudio"
  | "alwaysProxy";

const SERVICE_FEATURES: Record<SupportedService, readonly ServiceFeature[]> = {
  bilibili: ["alwaysProxy"],
  bluesky: ["alwaysProxy"],
  dailymotion: ["alwaysProxy"],
  facebook: ["alwaysProxy"],
  instagram: ["videoQuality", "alwaysProxy"],
  loom: ["alwaysProxy"],
  medal: ["alwaysProxy"],
  newgrounds: ["videoQuality", "alwaysProxy"],
  okru: ["videoQuality", "alwaysProxy"],
  pinterest: ["alwaysProxy"],
  reddit: ["alwaysProxy"],
  rutube: ["videoQuality", "alwaysProxy"],
  snapchat: ["alwaysProxy"],
  soundcloud: ["alwaysProxy"],
  streamable: ["videoQuality", "alwaysProxy"],
  tiktok: ["allowH265", "alwaysProxy"],
  tumblr: ["alwaysProxy"],
  twitch: ["videoQuality", "alwaysProxy"],
  twitter: ["convertGif", "alwaysProxy"],
  vimeo: ["videoQuality", "alwaysProxy"],
  vk: ["videoQuality", "alwaysProxy"],
  youtube: [
    "videoQuality",
    "videoCodec",
    "videoContainer",
    "betterAudio",
    "alwaysProxy",
  ],
};

export function serviceSupports(
  service: string,
  feature: ServiceFeature,
): boolean {
  const features =
    SERVICE_FEATURES[service.trim().toLowerCase() as SupportedService];
  return features?.includes(feature) ?? false;
}

// True when at least one service open during the beta reads this setting.
// Closed platforms (YouTube) are deliberately excluded so their controls are
// hidden until those services open.
export function featureHasOpenService(feature: ServiceFeature): boolean {
  return BETA_SERVICES.some((service) => serviceSupports(service, feature));
}
