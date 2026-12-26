import { describe, expect, it } from "vitest";

import { readPrefill } from "@/lib/prefill";

const VIDEO = "https://vimeo.com/123456789";

describe("readPrefill", () => {
  it("reads a plain hash link", () => {
    expect(readPrefill(`https://millemorales.test/fr#${VIDEO}`)).toBe(VIDEO);
  });

  it("reads a URI-encoded hash link", () => {
    expect(
      readPrefill(
        `https://millemorales.test/fr#${encodeURIComponent(VIDEO)}`,
      ),
    ).toBe(VIDEO);
  });

  it("reads a share_target query link", () => {
    expect(
      readPrefill(
        `https://millemorales.test/fr?u=${encodeURIComponent(VIDEO)}`,
      ),
    ).toBe(VIDEO);
  });

  it("decodes a double-encoded query link", () => {
    expect(
      readPrefill(
        `https://millemorales.test/fr?u=${encodeURIComponent(encodeURIComponent(VIDEO))}`,
      ),
    ).toBe(VIDEO);
  });

  it("prefers the hash over the query", () => {
    const other = "https://soundcloud.com/artist/track";
    expect(
      readPrefill(
        `https://millemorales.test/fr?u=${encodeURIComponent(other)}#${VIDEO}`,
      ),
    ).toBe(VIDEO);
  });

  it("accepts a bare domain and trims spaces", () => {
    expect(
      readPrefill(
        `https://millemorales.test/fr?u=${encodeURIComponent(" vimeo.com/123 ")}`,
      ),
    ).toBe("vimeo.com/123");
  });

  it("ignores empty and invalid values", () => {
    expect(readPrefill("https://millemorales.test/fr")).toBeNull();
    expect(readPrefill("https://millemorales.test/fr?u=")).toBeNull();
    expect(readPrefill("https://millemorales.test/fr#")).toBeNull();
    expect(readPrefill("not a url")).toBeNull();
    expect(readPrefill("https://millemorales.test/fr#section")).toBeNull();
    expect(readPrefill("https://millemorales.test/fr?u=notalink")).toBeNull();
  });

  it("falls back to the query when the fragment is a normal anchor", () => {
    expect(
      readPrefill(
        `https://millemorales.test/fr?u=${encodeURIComponent(VIDEO)}#section`,
      ),
    ).toBe(VIDEO);
  });

  it("accepts a bare domain in the fragment", () => {
    expect(readPrefill("https://millemorales.test/fr#vimeo.com/123")).toBe(
      "vimeo.com/123",
    );
  });

  it("rejects a non-http scheme", () => {
    expect(
      readPrefill(
        `https://millemorales.test/fr?u=${encodeURIComponent("ftp://vimeo.com/123")}`,
      ),
    ).toBeNull();
  });
});
