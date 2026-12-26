import { describe, expect, it } from "vitest";

import {
  featureHasOpenService,
  serviceSupports,
  type ServiceFeature,
} from "@/lib/capabilities";

describe("serviceSupports", () => {
  it("maps each API-only setting to the service that reads it", () => {
    expect(serviceSupports("youtube", "videoCodec")).toBe(true);
    expect(serviceSupports("youtube", "videoContainer")).toBe(true);
    expect(serviceSupports("youtube", "betterAudio")).toBe(true);
    expect(serviceSupports("tiktok", "allowH265")).toBe(true);
    expect(serviceSupports("twitter", "convertGif")).toBe(true);
    expect(serviceSupports("vimeo", "videoQuality")).toBe(true);
    expect(serviceSupports("vimeo", "videoCodec")).toBe(false);
    expect(serviceSupports("soundcloud", "videoQuality")).toBe(false);
  });

  it("tunnels every supported service", () => {
    for (const service of [
      "bilibili",
      "soundcloud",
      "twitter",
      "vimeo",
      "dailymotion",
    ]) {
      expect(serviceSupports(service, "alwaysProxy")).toBe(true);
    }
  });

  it("rejects unknown services and normalizes casing", () => {
    expect(serviceSupports("YouTube", "videoCodec")).toBe(true);
    expect(serviceSupports("unknown-service", "videoQuality")).toBe(false);
  });
});

describe("featureHasOpenService", () => {
  const cases: Array<[ServiceFeature, boolean]> = [
    ["videoQuality", true],
    ["convertGif", true],
    ["alwaysProxy", true],
    ["videoCodec", false],
    ["videoContainer", false],
    ["allowH265", true],
    ["betterAudio", false],
  ];

  it.each(cases)("%s -> %s while YouTube is closed", (feature, open) => {
    expect(featureHasOpenService(feature)).toBe(open);
  });
});
