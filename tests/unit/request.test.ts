import { describe, expect, it } from "vitest";

import {
  AUDIO_BITRATES,
  AUDIO_FORMATS,
  FETCH_MODES,
  VIDEO_CODECS,
  VIDEO_CONTAINERS,
  VIDEO_QUALITIES,
  buildRequestBody,
} from "@/lib/request";

describe("buildRequestBody", () => {
  it("builds an automatic request with only schema keys", () => {
    expect(
      buildRequestBody({
        url: "https://www.youtube.com/watch?v=test",
        mode: "auto",
        quality: "720",
        format: "mp3",
        bitrate: "128",
      }),
    ).toEqual({
      url: "https://www.youtube.com/watch?v=test",
      downloadMode: "auto",
      videoQuality: "720",
      filenameStyle: "basic",
      disableMetadata: false,
      localProcessing: "disabled",
    });
  });

  it("builds a muted request that keeps the video quality", () => {
    expect(
      buildRequestBody({
        url: "https://vimeo.com/123456789",
        mode: "mute",
        quality: "480",
        format: "mp3",
        bitrate: "128",
      }),
    ).toEqual({
      url: "https://vimeo.com/123456789",
      downloadMode: "mute",
      videoQuality: "480",
      filenameStyle: "basic",
      disableMetadata: false,
      localProcessing: "disabled",
    });
  });

  it("disables metadata when the preference is off", () => {
    expect(
      buildRequestBody({
        url: "https://vimeo.com/123456789",
        mode: "auto",
        quality: "1080",
        format: "mp3",
        bitrate: "128",
        metadataEnabled: false,
      }),
    ).toEqual({
      url: "https://vimeo.com/123456789",
      downloadMode: "auto",
      videoQuality: "1080",
      filenameStyle: "basic",
      disableMetadata: true,
      localProcessing: "disabled",
    });
  });

  it("builds an audio request with only schema keys", () => {
    expect(
      buildRequestBody({
        url: "https://soundcloud.com/artist/track",
        mode: "audio",
        quality: "1080",
        format: "ogg",
        bitrate: "320",
      }),
    ).toEqual({
      url: "https://soundcloud.com/artist/track",
      downloadMode: "audio",
      audioFormat: "ogg",
      audioBitrate: "320",
      filenameStyle: "basic",
      disableMetadata: false,
      localProcessing: "disabled",
    });
  });

  it("passes the chosen local processing mode", () => {
    const body = buildRequestBody({
      url: "https://vimeo.com/123456789",
      mode: "auto",
      quality: "1080",
      format: "mp3",
      bitrate: "128",
      localProcessing: "preferred",
    });

    expect(body.localProcessing).toBe("preferred");
    expect(
      buildRequestBody({
        url: "https://vimeo.com/123456789",
        mode: "audio",
        quality: "1080",
        format: "mp3",
        bitrate: "128",
        localProcessing: "forced",
      }).localProcessing,
    ).toBe("forced");
  });

  it("passes the chosen filename style", () => {
    expect(
      buildRequestBody({
        url: "https://vimeo.com/123456789",
        mode: "auto",
        quality: "1080",
        format: "mp3",
        bitrate: "128",
        filenameStyle: "nerdy",
      }),
    ).toMatchObject({ filenameStyle: "nerdy" });
  });

  it("adds subtitles to video requests only when a language is picked", () => {
    expect(
      buildRequestBody({
        url: "https://vimeo.com/123456789",
        mode: "auto",
        quality: "1080",
        format: "mp3",
        bitrate: "128",
        subtitleLang: "fr",
      }),
    ).toMatchObject({ subtitleLang: "fr" });

    expect(
      buildRequestBody({
        url: "https://vimeo.com/123456789",
        mode: "mute",
        quality: "1080",
        format: "mp3",
        bitrate: "128",
        subtitleLang: "none",
      }),
    ).not.toHaveProperty("subtitleLang");

    expect(
      buildRequestBody({
        url: "https://soundcloud.com/artist/track",
        mode: "audio",
        quality: "1080",
        format: "mp3",
        bitrate: "128",
        subtitleLang: "fr",
      }),
    ).not.toHaveProperty("subtitleLang");
  });
});

describe("API option lists", () => {
  it("stays within the pinned API enums", () => {
    expect(FETCH_MODES).toEqual(["auto", "audio", "mute"]);
    expect(VIDEO_QUALITIES).toEqual([
      "max",
      "2160",
      "1440",
      "1080",
      "720",
      "480",
      "360",
      "240",
      "144",
    ]);
    expect(VIDEO_CODECS).toEqual(["h264", "av1", "vp9"]);
    expect(VIDEO_CONTAINERS).toEqual(["auto", "mp4", "webm", "mkv"]);
    expect(AUDIO_FORMATS).toEqual(["best", "mp3", "ogg", "wav", "opus"]);
    expect(AUDIO_BITRATES).toEqual(["320", "256", "128", "96", "64", "8"]);
  });
});

describe("service-scoped request options", () => {
  const base = {
    url: "https://example.com/media",
    mode: "auto" as const,
    quality: "1080" as const,
    format: "mp3" as const,
    bitrate: "128" as const,
  };

  it("only sends the YouTube codec and container for YouTube", () => {
    expect(
      buildRequestBody({
        ...base,
        service: "youtube",
        codec: "av1",
        container: "webm",
      }),
    ).toMatchObject({
      youtubeVideoCodec: "av1",
      youtubeVideoContainer: "webm",
    });

    expect(
      buildRequestBody({
        ...base,
        service: "vimeo",
        codec: "av1",
        container: "webm",
      }),
    ).not.toHaveProperty("youtubeVideoCodec");
  });

  it("only sends H.265 for TikTok and only when enabled", () => {
    expect(
      buildRequestBody({ ...base, service: "tiktok", allowH265: true }),
    ).toMatchObject({ allowH265: true });

    expect(
      buildRequestBody({ ...base, service: "tiktok", allowH265: false }),
    ).not.toHaveProperty("allowH265");

    expect(
      buildRequestBody({ ...base, service: "vimeo", allowH265: true }),
    ).not.toHaveProperty("allowH265");
  });

  it("only sends GIF conversion for X/Twitter", () => {
    expect(
      buildRequestBody({ ...base, service: "twitter", convertGif: false }),
    ).toMatchObject({ convertGif: false });

    expect(
      buildRequestBody({ ...base, service: "vimeo", convertGif: false }),
    ).not.toHaveProperty("convertGif");
  });

  it("only sends better audio for YouTube audio requests", () => {
    expect(
      buildRequestBody({
        ...base,
        service: "youtube",
        mode: "audio",
        betterAudio: true,
      }),
    ).toMatchObject({ youtubeBetterAudio: true });

    expect(
      buildRequestBody({
        ...base,
        service: "youtube",
        mode: "auto",
        betterAudio: true,
      }),
    ).not.toHaveProperty("youtubeBetterAudio");

    expect(
      buildRequestBody({
        ...base,
        service: "soundcloud",
        mode: "audio",
        betterAudio: true,
      }),
    ).not.toHaveProperty("youtubeBetterAudio");
  });

  it("tunnels every service only when the preference is on", () => {
    expect(
      buildRequestBody({ ...base, service: "vimeo", alwaysProxy: true }),
    ).toMatchObject({ alwaysProxy: true });

    expect(
      buildRequestBody({ ...base, service: "vimeo", alwaysProxy: false }),
    ).not.toHaveProperty("alwaysProxy");

    expect(
      buildRequestBody({
        ...base,
        service: "soundcloud",
        mode: "audio",
        alwaysProxy: true,
      }),
    ).toMatchObject({ alwaysProxy: true });
  });
});
