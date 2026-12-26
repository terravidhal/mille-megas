import type { MetadataRoute } from "next";

import { buildRobots, isIndexable } from "@/lib/seo";

// Read SITE_INDEXABLE on each request so indexing can be enabled without a
// rebuild when the site opens to the public.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return buildRobots(isIndexable());
}
