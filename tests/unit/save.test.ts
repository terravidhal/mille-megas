import { describe, expect, it } from "vitest";

import {
  detectIOS,
  detectSaveCapabilities,
  detectStandalone,
  performSave,
  resolveSaveAction,
  type SaveCapabilities,
  type SaveHandlers,
  type SaveTarget,
} from "@/lib/save";

const target: SaveTarget = {
  url: "https://cdn.example/file.mp4",
  filename: "File.mp4",
};

function capabilities(
  overrides: Partial<SaveCapabilities> = {},
): SaveCapabilities {
  return {
    share: false,
    copy: false,
    isIOS: false,
    isStandalone: false,
    ...overrides,
  };
}

function handlers(overrides: Partial<SaveHandlers> = {}): SaveHandlers {
  return {
    download: () => {},
    share: null,
    copy: null,
    ...overrides,
  };
}

describe("detectIOS", () => {
  it("recognises iPhone, iPad and iPod user agents", () => {
    expect(detectIOS({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)" }))
      .toBe(true);
    expect(detectIOS({ userAgent: "Mozilla/5.0 (iPad; CPU OS 17_0)" })).toBe(
      true,
    );
    expect(detectIOS({ userAgent: "Mozilla/5.0 (iPod touch)" })).toBe(true);
  });

  it("treats iPadOS desktop user agents as iOS when touch is present", () => {
    expect(
      detectIOS({ userAgent: "Macintosh; Intel Mac OS X", platform: "MacIntel" }),
    ).toBe(false);
    expect(
      detectIOS({
        userAgent: "Macintosh; Intel Mac OS X",
        platform: "MacIntel",
        maxTouchPoints: 5,
      }),
    ).toBe(true);
  });

  it("returns false without a navigator", () => {
    expect(detectIOS(null)).toBe(false);
    expect(detectIOS(undefined)).toBe(false);
  });
});

describe("detectStandalone", () => {
  it("reads the display-mode media query", () => {
    expect(
      detectStandalone({ matchMedia: () => ({ matches: true }) }),
    ).toBe(true);
    expect(
      detectStandalone({ matchMedia: () => ({ matches: false }) }),
    ).toBe(false);
    expect(detectStandalone(null)).toBe(false);
  });
});

describe("detectSaveCapabilities", () => {
  it("reports share and copy support", () => {
    expect(
      detectSaveCapabilities(
        {
          share: () => Promise.resolve(),
          clipboard: { writeText: () => Promise.resolve() },
        },
        { matchMedia: () => ({ matches: false }) },
      ),
    ).toEqual({
      share: true,
      copy: true,
      isIOS: false,
      isStandalone: false,
    });
  });

  it("detects the installed iOS standalone flag", () => {
    expect(
      detectSaveCapabilities(
        { userAgent: "iPhone", standalone: true },
        undefined,
      ).isStandalone,
    ).toBe(true);
  });
});

describe("resolveSaveAction", () => {
  it("keeps download and ask as they are", () => {
    expect(resolveSaveAction("download", capabilities())).toBe("download");
    expect(resolveSaveAction("ask", capabilities())).toBe("ask");
  });

  it("falls back to ask when the method is unavailable", () => {
    expect(resolveSaveAction("share", capabilities())).toBe("ask");
    expect(resolveSaveAction("copy", capabilities())).toBe("ask");
  });

  it("uses share and copy when the device supports them", () => {
    expect(resolveSaveAction("share", capabilities({ share: true }))).toBe(
      "share",
    );
    expect(resolveSaveAction("copy", capabilities({ copy: true }))).toBe(
      "copy",
    );
  });
});

describe("performSave", () => {
  it("downloads through the handler", async () => {
    let called: SaveTarget | null = null;
    const outcome = await performSave(target, "download", handlers({
      download: (value) => {
        called = value;
      },
    }));

    expect(outcome).toBe("downloaded");
    expect(called).toEqual(target);
  });

  it("shares through the handler", async () => {
    let called: SaveTarget | null = null;
    const outcome = await performSave(target, "share", handlers({
      share: async (value) => {
        called = value;
      },
    }));

    expect(outcome).toBe("shared");
    expect(called).toEqual(target);
  });

  it("copies the URL through the handler", async () => {
    let copied = "";
    const outcome = await performSave(target, "copy", handlers({
      copy: async (text) => {
        copied = text;
      },
    }));

    expect(outcome).toBe("copied");
    expect(copied).toBe(target.url);
  });

  it("asks when the requested handler is missing", async () => {
    expect(await performSave(target, "share", handlers())).toBe("ask");
    expect(await performSave(target, "copy", handlers())).toBe("ask");
    expect(await performSave(target, "ask", handlers())).toBe("ask");
  });

  it("reports a cancelled share and a generic failure", async () => {
    const cancelled = new Error("cancelled");
    cancelled.name = "AbortError";

    expect(
      await performSave(target, "share", handlers({
        share: async () => {
          throw cancelled;
        },
      })),
    ).toBe("cancelled");

    expect(
      await performSave(target, "share", handlers({
        share: async () => {
          throw new Error("boom");
        },
      })),
    ).toBe("error");
  });
});
