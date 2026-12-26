export const PREFILL_PARAM = "u";

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function normalize(raw: string | null | undefined): string | null {
  if (!raw) return null;

  const trimmed = raw.trim();
  if (!trimmed) return null;

  // URLSearchParams already decodes once; the hash does not. Decode only when
  // the value is not a plain http(s) URL so a second pass cannot corrupt it.
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : decode(trimmed).trim();

  return candidate || null;
}

// A shared link must look like an http(s) URL or a bare domain. This keeps a
// regular page fragment such as `#section` from hiding a valid `?u=` link.
function looksLikeUrl(value: string): boolean {
  if (!value || /\s/.test(value)) return false;

  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      return (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        parsed.hostname.includes(".")
      );
    } catch {
      return false;
    }
  }

  try {
    return new URL(`https://${value}`).hostname.includes(".");
  } catch {
    return false;
  }
}

// Reads a shared link from `#<url>` or `?u=<url>`. The value may be
// URI-encoded. Returns null when neither is a usable link.
export function readPrefill(href: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(href);
  } catch {
    return null;
  }

  if (parsed.hash.length > 1) {
    const fromHash = normalize(parsed.hash.slice(1));
    if (fromHash && looksLikeUrl(fromHash)) return fromHash;
  }

  const fromQuery = normalize(parsed.searchParams.get(PREFILL_PARAM));
  return fromQuery && looksLikeUrl(fromQuery) ? fromQuery : null;
}
