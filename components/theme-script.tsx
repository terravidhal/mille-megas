"use client";

import { useServerInsertedHTML } from "next/navigation";

// Inserts the blocking theme script into the document Next.js generates. The
// nodes are server-only, so React does not warn about a script in a component.
export function ThemeScript({ html }: { html: string }) {
  useServerInsertedHTML(() => (
    <script dangerouslySetInnerHTML={{ __html: html }} />
  ));

  return null;
}
