import { describe, expect, it } from "vitest";

import { extractLinks, MAX_BATCH_LINKS } from "@/lib/batch";
import { formatSize, isClearlyLighter } from "@/lib/size";

describe("extractLinks", () => {
  it("reads links from lines and from a message, without duplicates", () => {
    const { links } = extractLinks(
      "Regarde https://vimeo.com/1, puis\nhttps://vimeo.com/2\nhttps://vimeo.com/1",
    );
    expect(links.map((link) => link.url)).toEqual([
      "https://vimeo.com/1",
      "https://vimeo.com/2",
    ]);
  });

  it("separates links glued together", () => {
    expect(
      extractLinks("https://vimeo.com/1https://vimeo.com/2").links,
    ).toHaveLength(2);
  });

  it("keeps closed and unsupported links so the list can explain them", () => {
    const { links } = extractLinks(
      "https://www.youtube.com/watch?v=abcdefghijk https://example.com/a",
    );
    expect(links.map((link) => link.kind)).toEqual(["closed", "unsupported"]);
  });

  it("stops at the limit and counts the rest", () => {
    const text = Array.from(
      { length: MAX_BATCH_LINKS + 3 },
      (_, index) => `https://vimeo.com/${index + 1}`,
    ).join("\n");
    const found = extractLinks(text);
    expect(found.links).toHaveLength(MAX_BATCH_LINKS);
    expect(found.dropped).toBe(3);
  });

  it("finds nothing in plain text", () => {
    expect(extractLinks("bonjour").links).toEqual([]);
  });
});

describe("sizes", () => {
  it("formats sizes in each language", () => {
    expect(formatSize(23_624_111, "fr")).toBe("23,6\u00a0Mo");
    expect(formatSize(23_624_111, "en")).toBe("23.6\u00a0MB");
    expect(formatSize(75_418, "fr")).toBe("75\u00a0Ko");
    expect(formatSize(999_700, "en")).toBe("1\u00a0MB");
    expect(formatSize(1_500_000_000, "fr")).toBe("1,5\u00a0Go");
  });

  it("ignores small gaps and unknown sizes", () => {
    expect(isClearlyLighter(22_595_622, 23_624_111)).toBe(false);
    expect(isClearlyLighter(5_000_000, 23_624_111)).toBe(true);
    expect(isClearlyLighter(undefined, 23_624_111)).toBe(false);
  });
});
