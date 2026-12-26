import { afterEach, describe, expect, it } from "vitest";

import { GET } from "@/app/api/version/route";
import { BUILD_VERSION } from "@/lib/version";

const original = process.env.BUILD_VERSION;

afterEach(() => {
  if (original === undefined) {
    delete process.env.BUILD_VERSION;
  } else {
    process.env.BUILD_VERSION = original;
  }
});

describe("GET /api/version", () => {
  it("returns the runtime build version", async () => {
    process.env.BUILD_VERSION = "runtime-42";

    const response = await GET();

    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({ version: "runtime-42" });
  });

  it("falls back to the public build version", async () => {
    delete process.env.BUILD_VERSION;

    const response = await GET();

    await expect(response.json()).resolves.toEqual({
      version: BUILD_VERSION,
    });
  });
});
