import { describe, expect, it } from "vitest";

import {
  ENGINE_SOURCE_URL,
  LICENSE_URL,
  ORIGIN_PROJECT_URL,
} from "@/lib/links";

const PINNED_COMMIT = "b560379b4991b8cd7ff7f17f324a19a7cc207239";

describe("licence links", () => {
  it("links the original project", () => {
    expect(ORIGIN_PROJECT_URL).toBe("https://github.com/imputnet/cobalt");
  });

  it("links the exact pinned engine commit", () => {
    expect(ENGINE_SOURCE_URL).toContain(PINNED_COMMIT);
  });

  it("links the AGPL licence", () => {
    expect(LICENSE_URL).toContain("LICENSE");
  });
});
