import type { Metadata } from "next";

import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: "404 — Mille Mégas",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFoundContent />;
}
