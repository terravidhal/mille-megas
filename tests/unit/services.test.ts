import { describe, expect, it } from "vitest";

import {
  BETA_SERVICES,
  analyzeUrl,
  displayService,
  resolveOpenServices,
  resolveSupportedServices,
} from "@/lib/services";

describe("analyzeUrl", () => {
  it("reports an empty input", () => {
    expect(analyzeUrl("   ")).toEqual({ kind: "empty" });
  });

  it("rejects non-http schemes", () => {
    expect(analyzeUrl("ftp://vimeo.com/123")).toEqual({ kind: "invalid" });
    expect(analyzeUrl("mailto:someone@example.org")).toEqual({ kind: "invalid" });
  });

  it("rejects malformed input", () => {
    expect(analyzeUrl("not a link")).toEqual({ kind: "invalid" });
    expect(analyzeUrl("https://localhost/watch")).toEqual({ kind: "invalid" });
  });

  it("adds a missing https scheme", () => {
    expect(analyzeUrl("vimeo.com/288386543")).toEqual({
      kind: "allowed",
      service: "vimeo",
      url: "https://vimeo.com/288386543",
    });
  });

  it("accepts every open service and its subdomains", () => {
    const cases = [
      ["https://www.bilibili.com/video/BV1xx", "bilibili"],
      ["https://www.bilibili.tv/en/video/1", "bilibili"],
      ["https://b23.tv/abc", "bilibili"],
      ["https://bsky.app/profile/user", "bluesky"],
      ["https://www.dailymotion.com/video/x8abc", "dailymotion"],
      ["https://dai.ly/x8abc", "dailymotion"],
      ["https://www.facebook.com/watch/?v=1", "facebook"],
      ["https://fb.watch/abc", "facebook"],
      ["https://www.instagram.com/reel/abc", "instagram"],
      ["https://ddinstagram.com/p/abc", "instagram"],
      ["https://d.ddinstagram.com/reel/abc", "instagram"],
      ["https://g.ddinstagram.com/p/abc", "instagram"],
      ["https://www.loom.com/share/abc", "loom"],
      ["https://medal.tv/games/clip/abc", "medal"],
      ["https://www.newgrounds.com/portal/view/1", "newgrounds"],
      ["https://ok.ru/video/1", "okru"],
      ["https://www.pinterest.com/pin/1", "pinterest"],
      ["https://www.pinterest.ca/pin/1", "pinterest"],
      ["https://pin.it/abc", "pinterest"],
      ["https://www.reddit.com/r/test/comments/1", "reddit"],
      ["https://redd.it/abc", "reddit"],
      ["https://rutube.ru/video/abc", "rutube"],
      ["https://www.snapchat.com/p/abc", "snapchat"],
      ["https://soundcloud.com/artist/track", "soundcloud"],
      ["https://on.soundcloud.com/abc", "soundcloud"],
      ["https://streamable.com/abc", "streamable"],
      ["https://www.tiktok.com/@user/video/123", "tiktok"],
      ["https://www.tiktok.com/@user/photo/123", "tiktok"],
      ["https://vm.tiktok.com/abc", "tiktok"],
      ["https://vt.tiktok.com/abc", "tiktok"],
      ["https://tumblr.com/post/1", "tumblr"],
      ["https://clips.twitch.tv/abc", "twitch"],
      ["https://www.twitch.tv/user", "twitch"],
      ["https://x.com/user/status/123", "twitter"],
      ["https://vxtwitter.com/user/status/123", "twitter"],
      ["https://t.co/abc", "twitter"],
      ["https://vimeo.com/288386543", "vimeo"],
      ["https://vk.com/video-1", "vk"],
      ["https://vkvideo.ru/video-1", "vk"],
    ] as const;

    for (const [input, expectedService] of cases) {
      const result = analyzeUrl(input);
      expect(result.kind).toBe("allowed");
      if (result.kind === "allowed") {
        expect(result.service).toBe(expectedService);
      }
    }
  });

  it("keeps YouTube closed during the beta", () => {
    for (const input of [
      "https://www.youtube.com/watch?v=test",
      "https://youtu.be/test",
    ]) {
      expect(analyzeUrl(input)).toMatchObject({
        kind: "closed",
        service: "youtube",
      });
    }

    for (const input of [
      "https://www.tiktok.com/@user/video/123",
      "https://x.com/user/status/123",
      "https://www.instagram.com/p/abc",
      "https://www.facebook.com/watch/?v=1",
    ]) {
      expect(analyzeUrl(input).kind).toBe("allowed");
    }
  });

  it("does not match look-alike domains", () => {
    expect(analyzeUrl("https://youtube.com.example.org/watch?v=test")).toEqual({
      kind: "unsupported",
      url: "https://youtube.com.example.org/watch?v=test",
    });
  });

  it("reports unknown services as unsupported", () => {
    expect(analyzeUrl("https://example.org/media")).toMatchObject({
      kind: "unsupported",
    });
  });
});

describe("displayService", () => {
  it("uses the known display names", () => {
    expect(displayService("youtube")).toBe("YouTube");
    expect(displayService("dailymotion")).toBe("Dailymotion");
    expect(displayService("twitter")).toBe("X (Twitter)");
    expect(displayService("okru")).toBe("OK");
    expect(displayService("twitch")).toBe("Twitch");
    expect(displayService("bluesky")).toBe("Bluesky");
  });

  it("maps the API aliases to their canonical display name", () => {
    expect(displayService("ok")).toBe("OK");
    expect(displayService("twitch clips")).toBe("Twitch");
    expect(displayService("bsky")).toBe("Bluesky");
  });

  it("capitalises unknown names and handles empty input", () => {
    expect(displayService("peertube")).toBe("Peertube");
    expect(displayService(undefined)).toBe("");
  });
});

describe("resolveOpenServices", () => {
  it("keeps only the beta services the API reports, in the stable order", () => {
    expect(
      resolveOpenServices(["Vimeo", "soundcloud", "youtube", "tiktok"]),
    ).toEqual(["soundcloud", "tiktok", "vimeo"]);
  });

  it("always adds the closed platform to the supported list", () => {
    expect(resolveSupportedServices(["vimeo", "soundcloud"])).toEqual([
      "soundcloud",
      "vimeo",
      "youtube",
    ]);
  });

  it("shows TikTok when the API reports it", () => {
    expect(resolveSupportedServices(["vimeo", "tiktok"])).toEqual([
      "tiktok",
      "vimeo",
      "youtube",
    ]);
  });

  it("maps the API aliases to our canonical names", () => {
    expect(
      resolveOpenServices(["ok", "twitch clips", "bsky", "youtube"]),
    ).toEqual(["bluesky", "okru", "twitch"]);
  });

  it("trims and ignores junk entries", () => {
    expect(
      resolveOpenServices(["  VIMEO  ", "", "dailymotion", "x"]),
    ).toEqual(["dailymotion", "vimeo"]);
  });

  it("falls back to the static list when the API reports nothing", () => {
    expect(resolveOpenServices([])).toEqual([...BETA_SERVICES]);
    expect(resolveOpenServices(null)).toEqual([...BETA_SERVICES]);
    expect(resolveOpenServices(undefined)).toEqual([...BETA_SERVICES]);
  });

  it("falls back when no beta service is present", () => {
    expect(resolveOpenServices(["youtube", "peertube"])).toEqual([
      ...BETA_SERVICES,
    ]);
  });
});
