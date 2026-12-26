import { describe, expect, it } from "vitest";

import { filenamePreviews } from "@/lib/filename";

const sample = { title: "Exemple", author: "Auteur" };

describe("filenamePreviews", () => {
  it("shows the classic id-only style", () => {
    expect(filenamePreviews("classic", sample)).toEqual({
      video: "youtube_dQw4w9WgXcQ_1080p_h264.mp4",
      audio: "youtube_dQw4w9WgXcQ_audio.mp3",
    });
  });

  it("shows the basic readable style", () => {
    expect(filenamePreviews("basic", sample)).toEqual({
      video: "Exemple - Auteur (1080p, h264).mp4",
      audio: "Exemple - Auteur.mp3",
    });
  });

  it("shows the pretty style with the service", () => {
    expect(filenamePreviews("pretty", sample)).toEqual({
      video: "Exemple - Auteur (1080p, h264, youtube).mp4",
      audio: "Exemple - Auteur (youtube).mp3",
    });
  });

  it("shows the nerdy style with the service and id", () => {
    expect(filenamePreviews("nerdy", sample)).toEqual({
      video: "Exemple - Auteur (1080p, h264, youtube, dQw4w9WgXcQ).mp4",
      audio: "Exemple - Auteur (youtube, dQw4w9WgXcQ).mp3",
    });
  });
});
