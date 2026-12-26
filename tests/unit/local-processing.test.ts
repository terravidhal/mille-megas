import { describe, expect, it } from "vitest";

import type { LocalResponse } from "@/lib/local-processing";
import {
  planLocalProcessing,
  planRemux,
  sanitizeInternalName,
} from "@/lib/local-processing";

const TUNNEL = "https://api.example/tunnel?id=1";
const SECOND = "https://api.example/tunnel?id=2";
const THIRD = "https://api.example/tunnel?id=3";

function response(overrides: Partial<LocalResponse>): LocalResponse {
  return {
    status: "local-processing",
    type: "merge",
    tunnel: [TUNNEL, SECOND],
    output: { type: "video/mp4", filename: "Ma vidéo (1080p).mp4" },
    ...overrides,
  };
}

describe("sanitizeInternalName", () => {
  it("removes accents, spaces and leading dashes", () => {
    expect(sanitizeInternalName("--Ma vidéo (1080p).mp4", "out.mp4")).toBe(
      "Ma_video_1080p_.mp4",
    );
  });

  it("falls back when nothing is left", () => {
    expect(sanitizeInternalName("---", "out.bin")).toBe("out.bin");
  });
});

describe("planLocalProcessing", () => {
  it("downloads a proxy response without the engine", () => {
    expect(
      planLocalProcessing(
        response({ type: "proxy", output: { type: "video/mp4", filename: "a.mp4" } }),
      ),
    ).toEqual({
      kind: "download",
      url: TUNNEL,
      filename: "a.mp4",
      mime: "video/mp4",
    });
  });

  it("merges video and audio with a stream copy", () => {
    const plan = planLocalProcessing(
      response({ audio: { copy: true, format: "mp4" } }),
    );

    expect(plan.kind).toBe("ffmpeg");
    if (plan.kind !== "ffmpeg") return;
    expect(plan.tunnels).toEqual([TUNNEL, SECOND]);
    expect(plan.args).toEqual([
      "-map",
      "0:v:0?",
      "-map",
      "1:a:0?",
      "-c:v",
      "copy",
      "-c:a",
      "copy",
      "-movflags",
      "+faststart",
    ]);
    expect(plan.outputName).toBe("Ma_video_1080p_.mp4");
    expect(plan.filename).toBe("Ma vidéo (1080p).mp4");
  });

  it("re-encodes audio when the API asks for it", () => {
    const plan = planLocalProcessing(
      response({
        audio: { copy: false, format: "mp3", bitrate: "128" },
      }),
    );

    expect(plan.kind).toBe("ffmpeg");
    if (plan.kind !== "ffmpeg") return;
    expect(plan.args).toContain("libmp3lame");
    expect(plan.args).toContain("128k");
  });

  it("adds the subtitle tunnel and moves it into MP4", () => {
    const plan = planLocalProcessing(
      response({
        tunnel: [TUNNEL, SECOND, THIRD],
        output: {
          type: "video/mp4",
          filename: "clip.mp4",
          subtitles: true,
        },
        audio: { copy: true },
      }),
    );

    expect(plan.kind).toBe("ffmpeg");
    if (plan.kind !== "ffmpeg") return;
    expect(plan.tunnels).toEqual([TUNNEL, SECOND, THIRD]);
    expect(plan.args).toContain("mov_text");
  });

  it("removes sound for a mute response", () => {
    const plan = planLocalProcessing(response({ type: "mute" }));

    expect(plan.kind).toBe("ffmpeg");
    if (plan.kind !== "ffmpeg") return;
    expect(plan.args).toEqual([
      "-map",
      "0:v:0?",
      "-an",
      "-c",
      "copy",
    ]);
  });

  it("extracts an audio stream without sound", () => {
    const plan = planLocalProcessing(
      response({
        type: "audio",
        output: { type: "audio/mpeg", filename: "track.mp3" },
        audio: { copy: true, format: "mp3" },
      }),
    );

    expect(plan.kind).toBe("ffmpeg");
    if (plan.kind !== "ffmpeg") return;
    expect(plan.args).toEqual([
      "-map",
      "0:a:0?",
      "-vn",
      "-c:a",
      "copy",
    ]);
  });

  it("refuses GIF conversion and HLS with the local engine", () => {
    expect(planLocalProcessing(response({ type: "gif" }))).toEqual({
      kind: "unsupported",
      reason: "gif",
    });
    expect(planLocalProcessing(response({ isHLS: true }))).toEqual({
      kind: "unsupported",
      reason: "hls",
    });
  });

  it("refuses a response without a usable tunnel", () => {
    expect(
      planLocalProcessing(response({ tunnel: ["ftp://example/media.mp4"] })),
    ).toEqual({ kind: "unsupported", reason: "missing" });
  });
});

describe("planRemux", () => {
  it("copies video streams into MP4", () => {
    const plan = planRemux(
      { name: "Film été.mp4", mime: "video/mp4" },
      "mp4",
    );

    expect(plan.args).toEqual([
      "-map",
      "0",
      "-c",
      "copy",
      "-movflags",
      "+faststart",
    ]);
    expect(plan.outputName).toBe("Film_ete.mp4");
    expect(plan.filename).toBe("Film été.mp4");
    expect(plan.reencoded).toBe(false);
  });

  it("copies video streams into Matroska without faststart", () => {
    const plan = planRemux(
      { name: "film.webm", mime: "video/webm" },
      "mkv",
    );

    expect(plan.args).toEqual(["-map", "0", "-c", "copy"]);
    expect(plan.mime).toBe("video/x-matroska");
  });

  it("re-encodes audio-only files to the requested format", () => {
    const plan = planRemux(
      { name: "voix.wav", mime: "audio/wav" },
      "mp3",
    );

    expect(plan.args).toEqual([
      "-vn",
      "-map",
      "0:a:0",
      "-c:a",
      "libmp3lame",
      "-map_metadata",
      "0",
      "-b:a",
      "192k",
    ]);
    expect(plan.reencoded).toBe(true);
    expect(plan.mime).toBe("audio/mpeg");
  });

  it("keeps the audio family in automatic mode", () => {
    expect(
      planRemux({ name: "track.ogg", mime: "audio/ogg" }, "auto").outputName,
    ).toBe("track.ogg");
    expect(
      planRemux({ name: "clip.mov", mime: "video/quicktime" }, "auto").outputName,
    ).toBe("clip.mp4");
  });
});
