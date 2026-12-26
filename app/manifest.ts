import type { MetadataRoute } from "next";

import { BRAND } from "@/lib/brand";

// Installable app plus Android share target. A share opens `/?u=<link>` and the
// proxy picks the language; the home page then pre-fills and starts the fetch.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${BRAND.name} — Collez un lien, récupérez le fichier`,
    short_name: BRAND.name,
    description:
      "Un outil simple, sans publicité ni traceur, pour récupérer le fichier d'une vidéo ou d'un son public.",
    lang: "fr",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: BRAND.background,
    theme_color: BRAND.background,
    categories: ["utilities", "multimedia"],
    icons: [
      {
        src: BRAND.icon192Src,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: BRAND.icon512Src,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: BRAND.iconMaskable192Src,
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: BRAND.iconMaskable512Src,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    share_target: {
      action: "/",
      method: "GET",
      enctype: "application/x-www-form-urlencoded",
      params: {
        url: "u",
      },
    },
  };
}
