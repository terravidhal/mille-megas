import { describe, expect, it } from "vitest";

import {
  extensionForType,
  filenameFromUrl,
  pickerAudioCover,
  pickerItemFilename,
  pickerItemThumbnail,
} from "@/lib/result";

describe("extensionForType", () => {
  it("maps the known media types", () => {
    expect(extensionForType("photo")).toBe("jpg");
    expect(extensionForType("video")).toBe("mp4");
    expect(extensionForType("gif")).toBe("gif");
    expect(extensionForType("audio")).toBe("mp3");
  });

  it("is case-insensitive and rejects unknown types", () => {
    expect(extensionForType("Video")).toBe("mp4");
    expect(extensionForType("document")).toBeNull();
    expect(extensionForType(undefined)).toBeNull();
  });
});

describe("filenameFromUrl", () => {
  it("keeps the decoded file name", () => {
    expect(filenameFromUrl("https://cdn.example/path/My%20clip.mp4?x=1")).toBe(
      "My clip.mp4",
    );
  });

  it("returns null when the URL has no path", () => {
    expect(filenameFromUrl("https://cdn.example/")).toBeNull();
    expect(filenameFromUrl("not a url")).toBeNull();
  });
});

describe("pickerItemFilename", () => {
  it("keeps the extension already present in the URL", () => {
    expect(
      pickerItemFilename(
        { type: "video", url: "https://cdn.example/clip.mp4" },
        0,
      ),
    ).toBe("clip.mp4");
  });

  it("adds an extension when the URL has none", () => {
    expect(
      pickerItemFilename({ type: "photo", url: "https://cdn.example/photo" }, 0),
    ).toBe("photo.jpg");
  });

  it("falls back to a numbered name", () => {
    expect(pickerItemFilename({ url: "https://cdn.example/" }, 2)).toBe(
      "media-3.bin",
    );
    expect(
      pickerItemFilename({ type: "video", url: "https://cdn.example/" }, 0),
    ).toBe("media-1.mp4");
  });
});

describe("pickerItemThumbnail", () => {
  it("prefers the explicit thumbnails", () => {
    expect(
      pickerItemThumbnail({
        type: "video",
        url: "https://cdn.example/v.mp4",
        thumbUrl: "https://cdn.example/v.jpg",
      }),
    ).toBe("https://cdn.example/v.jpg");
    expect(
      pickerItemThumbnail({
        type: "video",
        url: "https://cdn.example/v.mp4",
        thumb: "https://cdn.example/legacy.jpg",
      }),
    ).toBe("https://cdn.example/legacy.jpg");
  });

  it("uses the media URL for photos", () => {
    expect(
      pickerItemThumbnail({ type: "photo", url: "https://cdn.example/p.jpg" }),
    ).toBe("https://cdn.example/p.jpg");
  });

  it("returns null when there is nothing to show", () => {
    expect(
      pickerItemThumbnail({ type: "video", url: "https://cdn.example/v.mp4" }),
    ).toBeNull();
  });
});

describe("pickerAudioCover", () => {
  it("prefers the item that points at the audio URL", () => {
    expect(
      pickerAudioCover(
        [
          {
            type: "video",
            url: "https://cdn.example/v.mp4",
            thumbUrl: "https://cdn.example/v.jpg",
          },
          {
            type: "audio",
            url: "https://cdn.example/a.mp3",
            thumbUrl: "https://cdn.example/a.jpg",
          },
        ],
        "https://cdn.example/a.mp3",
      ),
    ).toBe("https://cdn.example/a.jpg");
  });

  it("falls back to any audio thumbnail, then any thumbnail", () => {
    expect(
      pickerAudioCover(
        [
          { type: "video", url: "https://cdn.example/v.mp4", thumbUrl: "v.jpg" },
          { type: "audio", url: "https://cdn.example/a.mp3", thumbUrl: "a.jpg" },
        ],
        "https://cdn.example/other.mp3",
      ),
    ).toBe("a.jpg");

    expect(
      pickerAudioCover(
        [
          { type: "video", url: "https://cdn.example/v.mp4", thumbUrl: "v.jpg" },
        ],
        "https://cdn.example/other.mp3",
      ),
    ).toBe("v.jpg");
  });

  it("returns null without any thumbnail", () => {
    expect(
      pickerAudioCover(
        [{ type: "audio", url: "https://cdn.example/a.mp3" }],
        "https://cdn.example/a.mp3",
      ),
    ).toBeNull();
  });
});
