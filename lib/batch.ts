import { analyzeUrl } from "./services";

export const MAX_BATCH_LINKS = 10;

export type BatchLink =
  | { kind: "allowed"; url: string; service: string }
  | { kind: "closed"; url: string; service: string }
  | { kind: "unsupported"; url: string };

export interface BatchLinks {
  links: BatchLink[];
  /** Links left out because the list was longer than the limit. */
  dropped: number;
}

// Reads every web address in a pasted text: one per line, or lost in a message.
export function extractLinks(text: string): BatchLinks {
  const seen = new Set<string>();
  const links: BatchLink[] = [];

  for (const match of text.matchAll(/https?:\/\/(?:(?!https?:\/\/)[^\s<>"'])+/gi)) {
    const raw = match[0].replace(/[),.;:!?\]]+$/, "");
    const analysis = analyzeUrl(raw);
    if (analysis.kind === "empty" || analysis.kind === "invalid") continue;
    if (seen.has(analysis.url)) continue;
    seen.add(analysis.url);
    links.push(
      analysis.kind === "unsupported"
        ? { kind: "unsupported", url: analysis.url }
        : { kind: analysis.kind, url: analysis.url, service: analysis.service },
    );
  }

  return {
    links: links.slice(0, MAX_BATCH_LINKS),
    dropped: Math.max(0, links.length - MAX_BATCH_LINKS),
  };
}
