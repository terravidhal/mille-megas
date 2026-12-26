import {
  CONTACT_URL,
  ENGINE_SOURCE_URL,
  LICENSE_URL,
  ORIGIN_PROJECT_URL,
} from "./links";
import type { Locale } from "./locales";

// Pages that may be indexed once the site is public.
export const PUBLIC_PAGE_SLUGS = [
  "a-propos",
  "journal",
  "faq",
  "communaute",
  "mentions-legales",
  "confidentialite",
  "conditions",
  "credits",
] as const;

// Pages kept out of search engines: they describe the engine or the service.
export const TECHNICAL_PAGE_SLUGS = ["source", "statut"] as const;

export const PAGE_SLUGS = [
  ...PUBLIC_PAGE_SLUGS,
  ...TECHNICAL_PAGE_SLUGS,
] as const;

export type PageSlug = (typeof PAGE_SLUGS)[number];
export type PublicPageSlug = (typeof PUBLIC_PAGE_SLUGS)[number];
export type TechnicalPageSlug = (typeof TECHNICAL_PAGE_SLUGS)[number];

export interface PageLink {
  label: string;
  href: string;
  external?: boolean;
  note?: string;
}

export type PageStatusTone = "open" | "partial" | "later" | "closed";

export type PageBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "links"; items: PageLink[] }
  | {
      kind: "status";
      rows: { label: string; state: string; tone: PageStatusTone }[];
    }
  | { kind: "note"; text: string };

export interface PageContent {
  title: string;
  description: string;
  intro: string;
  blocks: PageBlock[];
}

export function isPageSlug(value: string | undefined): value is PageSlug {
  return PAGE_SLUGS.includes(value as PageSlug);
}

export function isTechnicalPage(slug: PageSlug): boolean {
  return TECHNICAL_PAGE_SLUGS.includes(slug as TechnicalPageSlug);
}

export function pagePath(locale: Locale, slug: PageSlug): string {
  return `/${locale}/${slug}`;
}

const fr: Record<PageSlug, PageContent> = {
  "a-propos": {
    title: "À propos",
    description:
      "Mille Mégas récupère le fichier d'un média public à partir d'un simple lien, sans publicité ni traceur.",
    intro:
      "Mille Mégas est un outil simple pour garder une copie d'un média public. On colle un lien, on choisit la forme du fichier, et on le récupère.",
    blocks: [
      { kind: "heading", text: "Pourquoi cet outil" },
      {
        kind: "paragraph",
        text: "Les sites de téléchargement sont souvent couverts de publicités, de fenêtres trompeuses et de logiciels indésirables. Mille Mégas fait le contraire : une page calme, sans publicité, sans traceur, et un seul bouton.",
      },
      { kind: "heading", text: "Comment ça marche" },
      {
        kind: "paragraph",
        text: "Votre navigateur envoie le lien à notre service de traitement. Celui-ci retrouve le fichier chez le service d'origine et le renvoie au fur et à mesure. Rien n'est stocké sur nos serveurs.",
      },
      {
        kind: "list",
        items: [
          "Aucune inscription, aucun compte.",
          "Aucune publicité, aucune mesure d'audience.",
          "Le contenu n'est pas conservé : il passe, puis il disparaît.",
        ],
      },
      { kind: "heading", text: "Ce qui est ouvert aujourd'hui" },
      {
        kind: "paragraph",
        text: "La plupart des services sont ouverts pendant la bêta : SoundCloud, Vimeo, Dailymotion, X, Instagram, Facebook, Reddit, Bilibili, TikTok, Twitch, VK et bien d'autres. YouTube est en pause pour le moment.",
      },
      { kind: "heading", text: "Un outil responsable" },
      {
        kind: "paragraph",
        text: "Mille Mégas sert à récupérer un contenu public et gratuit, comme le ferait un navigateur. Vous restez responsable de ce que vous en faites : respectez les droits des créateurs et les licences.",
      },
      {
        kind: "paragraph",
        text: "Le moteur de traitement est un logiciel libre. Son code, sa licence et les crédits sont indiqués sur les pages dédiées.",
      },
      {
        kind: "links",
        items: [
          { label: "Code source du moteur", href: "/source" },
          { label: "Crédits et licences", href: "/credits" },
        ],
      },
    ],
  },
  journal: {
    title: "Journal des versions",
    description:
      "Le journal des versions de Mille Mégas : les changements livrés sur le site, sans promesse de date.",
    intro:
      "Ce journal suit les versions du site. Chaque entrée décrit ce qui est déjà en ligne. Une fonction annoncée comme à venir n'a pas de date promise.",
    blocks: [
      { kind: "heading", text: "Version du 14 décembre 2026 — pages publiques et hors-ligne" },
      {
        kind: "list",
        items: [
          "Nouvelles pages FAQ, communauté et contact, et mentions légales.",
          "Journal des versions réuni sur une page dédiée, avec de vrais liens dans le pied de page.",
          "Application installable avec un service worker : coquille hors ligne, cache des fichiers statiques et bannière de mise à jour.",
          "Partage système vérifié : un lien partagé arrive dans l'adresse et pré-remplit le champ.",
        ],
      },
      { kind: "heading", text: "Version du 14 décembre 2026 — traitement local" },
      {
        kind: "list",
        items: [
          "Le navigateur peut assembler la vidéo et le son avec un moteur FFmpeg LGPL servi par le site.",
          "La file de traitement affiche le téléchargement, le chargement du moteur et l'assemblage.",
          "La page Réparer fonctionne sur les fichiers locaux, sans envoi au serveur.",
        ],
      },
      { kind: "heading", text: "Version du 14 décembre 2026 — réglages avancés" },
      {
        kind: "list",
        items: [
          "Import, export, réinitialisation et vidage du cache des réglages.",
          "Instance personnalisée avec clé d'accès et avertissement clair.",
          "Page d'infos techniques et réglages d'accessibilité.",
        ],
      },
      { kind: "heading", text: "Version du 14 décembre 2026 — interface plus calme" },
      {
        kind: "list",
        items: [
          "Fond noir uni, bordures fines et éléments blancs, sans dégradé ni halo.",
          "Le violet porte le logo, les actions principales et les états actifs.",
          "Réglages rangés par sections, plateformes prises en charge et file de traitement.",
        ],
      },
      { kind: "heading", text: "Version du 13 décembre 2026 — premiers lots de la bêta" },
      {
        kind: "list",
        items: [
          "Collez un lien, choisissez un mode et récupérez le fichier.",
          "Raccourcis clavier, liste des services lue depuis l'API et bannière de nouvelle version.",
          "Pages publiques en français et en anglais, avec un pied de page sans ancre.",
        ],
      },
      {
        kind: "note",
        text: "Une entrée n'est ajoutée que lorsque le changement est en ligne. Les dates servent de repère, pas d'engagement.",
      },
    ],
  },
  faq: {
    title: "FAQ",
    description:
      "Les questions fréquentes sur Mille Mégas : gratuité, comptes, stockage, formats, iPhone, traitement local et contact.",
    intro:
      "Les réponses aux questions qui reviennent le plus. Si une réponse manque, la page Communauté indique comment écrire à l'équipe.",
    blocks: [
      { kind: "heading", text: "Le service est-il gratuit ?" },
      {
        kind: "paragraph",
        text: "Oui. Mille Mégas est gratuit pendant la bêta. Le site n'affiche pas de publicité, ne propose pas de dons et ne demande pas d'abonnement.",
      },
      { kind: "heading", text: "Faut-il créer un compte ?" },
      {
        kind: "paragraph",
        text: "Non. Il n'y a ni compte, ni connexion, ni profil. Les réglages restent dans le navigateur, sur l'appareil.",
      },
      { kind: "heading", text: "Les fichiers sont-ils stockés sur vos serveurs ?" },
      {
        kind: "paragraph",
        text: "Non. Le service relaie le fichier pendant le téléchargement, puis efface la courte fiche temporaire qui contient les adresses. Le média lui-même n'est pas enregistré.",
      },
      { kind: "heading", text: "Pourquoi YouTube ne fonctionne-t-il pas ?" },
      {
        kind: "paragraph",
        text: "Le téléchargement depuis YouTube est suspendu pour le moment, en raison de restrictions du côté de YouTube. Nous sommes désolés pour la gêne occasionnée.",
      },
      { kind: "heading", text: "Quels formats et quelles qualités sont disponibles ?" },
      {
        kind: "paragraph",
        text: "Le mode vidéo propose plusieurs qualités, jusqu'à la meilleure disponible. Le mode audio propose les formats et débits courants. Le mode muet garde la vidéo sans le son.",
      },
      { kind: "heading", text: "Que se passe-t-il sur iPhone ou iPad ?" },
      {
        kind: "paragraph",
        text: "Safari télécharge le fichier quand le lien pointe directement vers un média. Pour un fichier assemblé, le menu de partage permet de choisir « Enregistrer dans Fichiers ». La page Réglages rappelle ce parcours.",
      },
      { kind: "heading", text: "À quoi sert le traitement local ?" },
      {
        kind: "paragraph",
        text: "Il assemble la vidéo et le son dans le navigateur, sans envoyer les fichiers à un serveur pour l'assemblage. Il se règle sur Désactivé, Si nécessaire ou Toujours. Le moteur n'est téléchargé qu'au premier usage.",
      },
      { kind: "heading", text: "Puis-je utiliser une autre instance ?" },
      {
        kind: "paragraph",
        text: "Oui, depuis la section Avancé des réglages. Une instance personnalisée est un service tiers : sa disponibilité et le traitement de vos liens ne dépendent plus de Mille Mégas.",
      },
      { kind: "heading", text: "Mes réglages quittent-ils l'appareil ?" },
      {
        kind: "paragraph",
        text: "Non. Ils sont enregistrés dans le stockage local du navigateur. L'export crée un fichier que vous téléchargez vous-même. La page Confidentialité détaille les données réellement traitées.",
      },
      {
        kind: "links",
        items: [
          { label: "Confidentialité", href: "/confidentialite" },
          { label: "Communauté et contact", href: "/communaute" },
        ],
      },
    ],
  },
  communaute: {
    title: "Communauté et contact",
    description:
      "Comment joindre Mille Mégas pendant la bêta, et ce qui n'existe pas encore comme espace communautaire.",
    intro:
      "La communauté n'a pas encore de forum, de salon de discussion ni de compte sur un réseau social. Ces espaces n'existent pas aujourd'hui, donc ils ne sont pas annoncés.",
    blocks: [
      { kind: "heading", text: "Le seul canal ouvert" },
      {
        kind: "paragraph",
        text: "Pour l'instant, le contact se fait par courriel. Écrivez à l'équipe : un message clair avec le lien concerné et, si possible, une capture d'écran aide beaucoup.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Écrire à l'équipe",
            href: CONTACT_URL,
            note: "Adresse de contact de la bêta. Aucun autre réseau n'est officiel.",
          },
        ],
      },
      { kind: "heading", text: "Ce que vous pouvez signaler" },
      {
        kind: "list",
        items: [
          "Un lien qui n'est pas reconnu alors que le service devrait fonctionner.",
          "Un message d'erreur peu clair ou une traduction à corriger.",
          "Un problème d'accessibilité, de contraste ou de navigation au clavier.",
          "Une page ou un réglage qui se comporte mal sur votre appareil.",
        ],
      },
      { kind: "heading", text: "Ce qui n'existe pas encore" },
      {
        kind: "list",
        items: [
          "Pas de serveur de discussion et pas de forum.",
          "Pas de compte sur un réseau social pour le projet.",
          "Pas de dons, pas de boutique et pas d'abonnement.",
          "Pas de formulaire hébergé : seul le courriel est ouvert.",
        ],
      },
      { kind: "heading", text: "Réponse" },
      {
        kind: "paragraph",
        text: "Les messages sont lus pendant la bêta, mais aucune réponse immédiate n'est garantie. Ne joignez pas de fichier volumineux ni de données sensibles : décrivez le problème et le lien suffit.",
      },
      {
        kind: "note",
        text: "Quand un espace communautaire officiel ouvrira, il sera annoncé sur cette page et dans le journal des versions. Aucune adresse non listée ici n'est officielle.",
      },
    ],
  },
  "mentions-legales": {
    title: "Mentions légales",
    description:
      "Les mentions légales simples de Mille Mégas : éditeur, contact, hébergement, licence et données personnelles.",
    intro:
      "Cette page rassemble les informations légales de base. Elle ne publie ni adresse postale, ni ville, ni pays.",
    blocks: [
      { kind: "heading", text: "Éditeur" },
      {
        kind: "paragraph",
        text: "Mille Mégas est un projet indépendant, édité et maintenu par l'équipe Mille Mégas. Le site est proposé gratuitement pendant une bêta.",
      },
      { kind: "heading", text: "Contact" },
      {
        kind: "paragraph",
        text: "Pour toute question, utilisez l'adresse de contact ci-dessous. C'est le seul canal officiel pendant la bêta.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Écrire à l'équipe",
            href: CONTACT_URL,
            note: "Contact de la bêta.",
          },
        ],
      },
      { kind: "heading", text: "Hébergement" },
      {
        kind: "paragraph",
        text: "Le site et son service de traitement sont hébergés par un prestataire technique. Les coordonnées de l'hébergeur peuvent être obtenues sur demande à l'adresse de contact.",
      },
      { kind: "heading", text: "Propriété intellectuelle" },
      {
        kind: "paragraph",
        text: "Le code de notre site est publié sous licence AGPL-3.0. Le nom, le logo et les textes de Mille Mégas nous appartiennent. Le moteur de traitement est un logiciel libre utilisé sans modification ; sa licence et son origine sont indiquées sur les pages dédiées.",
      },
      {
        kind: "links",
        items: [
          { label: "Crédits et licences", href: "/credits" },
          { label: "Code source", href: "/source" },
        ],
      },
      { kind: "heading", text: "Données personnelles" },
      {
        kind: "paragraph",
        text: "Le site ne demande pas de compte, n'affiche pas de publicité et n'utilise pas de traceur. Le média demandé n'est pas conservé. La page Confidentialité décrit les données techniques nécessaires au service.",
      },
      {
        kind: "links",
        items: [{ label: "Confidentialité", href: "/confidentialite" }],
      },
      { kind: "heading", text: "Cookies et stockage local" },
      {
        kind: "paragraph",
        text: "Aucun cookie publicitaire ou de mesure d'audience n'est posé. Le stockage local garde les réglages sur l'appareil. Le service worker met en cache des fichiers du site pour le mode hors ligne, et ces données restent locales.",
      },
      { kind: "heading", text: "Responsabilité" },
      {
        kind: "paragraph",
        text: "Le service est fourni tel quel, sans garantie de disponibilité ni de résultat. Vous restez responsable du respect des droits des créateurs et de la licence des contenus récupérés.",
      },
      {
        kind: "links",
        items: [{ label: "Conditions d'utilisation", href: "/conditions" }],
      },
      {
        kind: "note",
        text: "Dernière mise à jour : 14 décembre 2026. Cette page peut évoluer avec le service ; la version en ligne fait foi.",
      },
    ],
  },
  confidentialite: {
    title: "Confidentialité",
    description:
      "Comment Mille Mégas traite les données : pas de compte, pas de publicité, pas de traceur, et aucun contenu conservé.",
    intro:
      "Cette page explique quelles données passent par Mille Mégas. Elle décrit le site tel qu'il fonctionne aujourd'hui.",
    blocks: [
      { kind: "heading", text: "Aucun compte, aucune publicité, aucun traceur" },
      {
        kind: "paragraph",
        text: "Mille Mégas ne demande pas de compte. Le site n'affiche pas de publicité et n'utilise ni cookie de mesure d'audience, ni traceur publicitaire.",
      },
      { kind: "heading", text: "Les données nécessaires au service" },
      {
        kind: "paragraph",
        text: "Quand vous demandez un fichier, votre navigateur envoie l'adresse du média à notre service de traitement. Le service reçoit aussi des données techniques indispensables pour répondre : adresse réseau, type de navigateur, date et heure.",
      },
      {
        kind: "paragraph",
        text: "Ces données servent à traiter la demande, à protéger le service contre les abus et à corriger les pannes. Elles ne servent pas à construire un profil publicitaire.",
      },
      { kind: "heading", text: "Ce qui n'est pas conservé" },
      {
        kind: "paragraph",
        text: "Le média lui-même n'est jamais enregistré sur le serveur. Le service garde seulement, pendant environ 90 secondes en mémoire, une courte fiche chiffrée qui contient les adresses nécessaires au transfert. Ensuite, elle est effacée.",
      },
      {
        kind: "paragraph",
        text: "Le site ne conserve pas l'historique de vos liens.",
      },
      { kind: "heading", text: "Journaux techniques" },
      {
        kind: "paragraph",
        text: "Des journaux techniques peuvent être tenus pour la sécurité et le diagnostic. Ils sont limités, ne contiennent pas le contenu téléchargé et sont conservés peu de temps. Ils ne sont pas utilisés pour de la publicité.",
      },
      { kind: "heading", text: "Services tiers" },
      {
        kind: "paragraph",
        text: "Quand la protection anti-robot est active, le site charge un défi Cloudflare Turnstile. Ce défi est fourni par Cloudflare et peut recevoir des données techniques (adresse réseau, type de navigateur) pour vérifier qu'il s'agit d'une personne et non d'un robot. Cloudflare ne reçoit pas l'adresse du média. Aucun autre service tiers n'est contacté.",
      },
      { kind: "heading", text: "Vos droits" },
      {
        kind: "paragraph",
        text: "Comme le site ne crée pas de compte et ne construit pas de profil, il n'y a pas de profil utilisateur à consulter ou à supprimer. Pour toute question, un moyen de contact sera publié avant l'ouverture au public.",
      },
    ],
  },
  conditions: {
    title: "Conditions",
    description:
      "Les règles d'utilisation de Mille Mégas : contenu public, respect des droits des créateurs, service sans garantie.",
    intro:
      "Ces conditions expliquent les règles d'utilisation de Mille Mégas. Elles s'appliquent à toutes les personnes qui utilisent le site.",
    blocks: [
      { kind: "heading", text: "Le service" },
      {
        kind: "paragraph",
        text: "Mille Mégas est un outil gratuit qui aide à récupérer un fichier à partir d'un lien public. Le service est fourni tel quel, sans garantie de disponibilité ni de résultat.",
      },
      { kind: "heading", text: "Usage autorisé" },
      {
        kind: "paragraph",
        text: "Utilisez Mille Mégas uniquement pour du contenu public et gratuit, comme vous le feriez avec un navigateur. Vous êtes responsable du respect du droit d'auteur, des licences et des droits des créateurs.",
      },
      {
        kind: "list",
        items: [
          "Ne l'utilisez pas pour contourner un paiement, un accès privé ou une protection technique.",
          "Ne l'utilisez pas pour du contenu illégal ou pour nuire à quelqu'un.",
          "Citez les créateurs quand vous réutilisez leur travail.",
        ],
      },
      { kind: "heading", text: "Aucun stockage du contenu" },
      {
        kind: "paragraph",
        text: "Le service ne conserve pas les médias. Il relaie le fichier pendant le téléchargement, puis la fiche temporaire est effacée.",
      },
      { kind: "heading", text: "Limites et abus" },
      {
        kind: "paragraph",
        text: "Pour protéger le service, nous pouvons limiter le nombre de demandes, fermer temporairement un service ou refuser un accès. Ces limites peuvent changer sans préavis.",
      },
      { kind: "heading", text: "Responsabilité" },
      {
        kind: "paragraph",
        text: "Mille Mégas ne contrôle pas le contenu récupéré et ne peut pas être tenu responsable de l'usage qui en est fait. Le service peut être modifié ou arrêté à tout moment.",
      },
      { kind: "heading", text: "Modifications" },
      {
        kind: "paragraph",
        text: "Ces conditions peuvent évoluer avec le service. La version en ligne fait foi.",
      },
    ],
  },
  credits: {
    title: "Crédits",
    description:
      "Les crédits de Mille Mégas : projet d'origine, licences, bibliothèques et remerciements.",
    intro:
      "Mille Mégas existe grâce à un logiciel libre et à plusieurs outils de qualité. Cette page dit qui remercier et sous quelles licences.",
    blocks: [
      { kind: "heading", text: "Le moteur de traitement" },
      {
        kind: "paragraph",
        text: "Le moteur est l'API du projet cobalt, créé par imput et ses contributeurs. Nous utilisons cette API sans la modifier, épinglée à un commit précis.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Projet d'origine (cobalt)",
            href: ORIGIN_PROJECT_URL,
            external: true,
          },
          {
            label: "Commit exact utilisé",
            href: ENGINE_SOURCE_URL,
            external: true,
          },
          {
            label: "Licence AGPL-3.0 du moteur",
            href: LICENSE_URL,
            external: true,
          },
        ],
      },
      { kind: "heading", text: "Le site" },
      {
        kind: "paragraph",
        text: "Le site que vous voyez est notre propre code. Il ne réutilise pas le site d'origine, son design ni sa mascotte. Notre code est publié sous licence AGPL-3.0, comme le moteur.",
      },
      { kind: "heading", text: "Marque et mascotte" },
      {
        kind: "paragraph",
        text: "Le nom, la mascotte et les illustrations du projet d'origine appartiennent à leurs auteurs. Mille Mégas n'est pas un site officiel du projet d'origine et n'utilise pas ces éléments dans sa marque.",
      },
      { kind: "heading", text: "Bibliothèques" },
      {
        kind: "paragraph",
        text: "Le site est construit avec Next.js, React et Tailwind CSS, publiés sous licence MIT. Merci à leurs auteurs et à toutes les personnes qui maintiennent ces outils.",
      },
      { kind: "heading", text: "Traitement local" },
      {
        kind: "paragraph",
        text: "Le traitement local utilise FFmpeg 5.1.10 compilé en WebAssembly sans option GPL : le moteur est sous LGPL-2.1 ou ultérieure. Il est servi par Mille Mégas, chargé seulement à la demande, et sa configuration exacte est publiée avec lui.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Licence du moteur local (LGPL)",
            href: "https://millemegas.terravidhal.me/ffmpeg/licenses/license.txt",
            external: true,
          },
          {
            label: "Configuration de compilation et version",
            href: "https://millemegas.terravidhal.me/ffmpeg/licenses/version.txt",
            external: true,
          },
        ],
      },
      {
        kind: "paragraph",
        text: "Merci aussi aux personnes qui testent Mille Mégas et signalent les problèmes.",
      },
    ],
  },
  source: {
    title: "Code source",
    description:
      "Le code source du moteur de Mille Mégas, épinglé à un commit exact, comme l'exige la licence AGPL-3.0.",
    intro:
      "Cette page donne accès au code du moteur de traitement, comme l'exige sa licence AGPL-3.0.",
    blocks: [
      { kind: "heading", text: "Moteur non modifié" },
      {
        kind: "paragraph",
        text: "Mille Mégas utilise l'API du projet cobalt sans modification. Le code correspond exactement au commit indiqué ci-dessous.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Commit exact du moteur",
            href: ENGINE_SOURCE_URL,
            external: true,
          },
          {
            label: "Projet d'origine",
            href: ORIGIN_PROJECT_URL,
            external: true,
          },
          {
            label: "Dépôt du site",
            href: "https://github.com/terravidhal/mille-megas",
            external: true,
          },
          {
            label: "Licence AGPL-3.0",
            href: LICENSE_URL,
            external: true,
          },
        ],
      },
      { kind: "heading", text: "Notre site" },
      {
        kind: "paragraph",
        text: "Le site est notre propre code, publié sous AGPL-3.0. Le dépôt est public : github.com/terravidhal/mille-megas.",
      },
      { kind: "heading", text: "Pourquoi cette page" },
      {
        kind: "paragraph",
        text: "La licence AGPL-3.0 demande que les personnes qui utilisent le logiciel par le réseau puissent obtenir le code source correspondant. Cette page rend ce code accessible.",
      },
      {
        kind: "note",
        text: "Aucune modification n'a été apportée au moteur pour la bêta.",
      },
      {
        kind: "links",
        items: [{ label: "Crédits et licences", href: "/credits" }],
      },
    ],
  },
  statut: {
    title: "Statut des services",
    description:
      "Les services ouverts pendant la bêta de Mille Mégas et ceux qui arriveront plus tard.",
    intro:
      "Cette page indique quels services sont ouverts. Elle décrit l'état prévu du service, pas une mesure en temps réel.",
    blocks: [
      {
        kind: "status",
        rows: [
          {
            label:
              "SoundCloud, Vimeo, Dailymotion, TikTok, Bilibili, Twitch, Pinterest, Tumblr, VK, Bluesky, Loom, Medal, Newgrounds, OK, Rutube, Snapchat, Streamable",
            state: "Ouvertes",
            tone: "open",
          },
          {
            label:
              "Instagram, X, Facebook, Reddit",
            state: "Publications publiques seulement",
            tone: "partial",
          },
          {
            label:
              "YouTube",
            state: "En pause",
            tone: "later",
          },
        ],
      },
      {
        kind: "note",
        text: "La surveillance automatique et l'état en temps réel arriveront dans une prochaine étape. En cas de panne, réessayez un peu plus tard.",
      },
      { kind: "heading", text: "Pourquoi YouTube est en pause" },
      {
        kind: "paragraph",
        text: "Le téléchargement depuis YouTube est suspendu en raison de restrictions du côté de YouTube. Cette page sera mise à jour dès que la situation change.",
      },
      { kind: "heading", text: "Publications privées" },
      {
        kind: "paragraph",
        text: "Mille Mégas récupère les publications ouvertes à tous. Sur Instagram, X, Facebook et Reddit, certaines sont privées ou réservées aux personnes connectées : elles ne sont pas accessibles ici.",
      },
      { kind: "heading", text: "En cas de problème" },
      {
        kind: "paragraph",
        text: "Si un service ne répond pas, le site affiche un message clair. Vous pouvez réessayer avec un autre lien ou revenir plus tard.",
      },
    ],
  },
};

const en: Record<PageSlug, PageContent> = {
  "a-propos": {
    title: "About",
    description:
      "Mille Megas saves the file from a public media link, with no ads and no trackers.",
    intro:
      "Mille Megas is a simple tool to keep a copy of public media. Paste a link, choose the file you want, and fetch it.",
    blocks: [
      { kind: "heading", text: "Why this tool" },
      {
        kind: "paragraph",
        text: "Download sites are often covered with ads, misleading windows and unwanted software. Mille Megas does the opposite: a calm page, no ads, no trackers, and a single button.",
      },
      { kind: "heading", text: "How it works" },
      {
        kind: "paragraph",
        text: "Your browser sends the link to our processing service. The service finds the file at the origin service and streams it back as it goes. Nothing is stored on our servers.",
      },
      {
        kind: "list",
        items: [
          "No sign-up, no account.",
          "No ads, no audience measurement.",
          "The content is not kept: it passes through, then it is gone.",
        ],
      },
      { kind: "heading", text: "What is open today" },
      {
        kind: "paragraph",
        text: "Most services are open during the beta: SoundCloud, Vimeo, Dailymotion, X, Instagram, Facebook, Reddit, Bilibili, TikTok, Twitch, VK and many more. YouTube is paused for now.",
      },
      { kind: "heading", text: "A responsible tool" },
      {
        kind: "paragraph",
        text: "Mille Megas is meant to fetch public, free content, just as a browser would. You remain responsible for what you do with it: respect creators' rights and licences.",
      },
      {
        kind: "paragraph",
        text: "The processing engine is free software. Its code, licence and credits are listed on the dedicated pages.",
      },
      {
        kind: "links",
        items: [
          { label: "Engine source code", href: "/source" },
          { label: "Credits and licences", href: "/credits" },
        ],
      },
    ],
  },
  journal: {
    title: "Changelog",
    description:
      "The Mille Megas changelog: what shipped on the site, without promised dates.",
    intro:
      "This journal follows the site versions. Each entry describes what is already online. A feature marked as coming later has no promised date.",
    blocks: [
      { kind: "heading", text: "December 14, 2026 — public pages and offline" },
      {
        kind: "list",
        items: [
          "New FAQ, community and contact, and legal notice pages.",
          "The changelog now lives on its own page, with real links in the footer.",
          "Installable app with a service worker: offline shell, static file cache and update banner.",
          "Verified system sharing: a shared link lands in the address and pre-fills the field.",
        ],
      },
      { kind: "heading", text: "December 14, 2026 — local processing" },
      {
        kind: "list",
        items: [
          "The browser can assemble video and audio with an LGPL FFmpeg engine served by the site.",
          "The processing queue shows downloading, engine loading and assembling.",
          "The Repair page works on local files, without sending them to a server.",
        ],
      },
      { kind: "heading", text: "December 14, 2026 — advanced settings" },
      {
        kind: "list",
        items: [
          "Import, export, reset and cache clearing for settings.",
          "Custom instance with an access key and a clear warning.",
          "Technical info page and accessibility settings.",
        ],
      },
      { kind: "heading", text: "December 14, 2026 — a quieter interface" },
      {
        kind: "list",
        items: [
          "Flat black background, thin borders and white elements, with no gradients or glows.",
          "Violet carries the logo, primary actions and active states.",
          "Settings grouped by section, supported platforms and processing queue.",
        ],
      },
      { kind: "heading", text: "December 13, 2026 — first beta batches" },
      {
        kind: "list",
        items: [
          "Paste a link, choose a mode and fetch the file.",
          "Keyboard shortcuts, the service list read from the API and the new-version banner.",
          "Public pages in French and English, with a footer that uses no anchors.",
        ],
      },
      {
        kind: "note",
        text: "An entry is added only when the change is online. Dates are a reference point, not a commitment.",
      },
    ],
  },
  faq: {
    title: "FAQ",
    description:
      "Frequently asked questions about Mille Megas: free service, accounts, storage, formats, iPhone, local processing and contact.",
    intro:
      "Answers to the questions that come up most. If something is missing, the Community page explains how to write to the team.",
    blocks: [
      { kind: "heading", text: "Is the service free?" },
      {
        kind: "paragraph",
        text: "Yes. Mille Megas is free during the beta. The site shows no ads, takes no donations and asks for no subscription.",
      },
      { kind: "heading", text: "Do I need an account?" },
      {
        kind: "paragraph",
        text: "No. There is no account, sign-in or profile. Settings stay in the browser, on the device.",
      },
      { kind: "heading", text: "Are files stored on your servers?" },
      {
        kind: "paragraph",
        text: "No. The service relays the file during the download, then erases the short-lived record that holds the addresses. The media itself is not saved.",
      },
      { kind: "heading", text: "Why does YouTube not work?" },
      {
        kind: "paragraph",
        text: "Downloads from YouTube are on hold for now because of restrictions on YouTube's side. We are sorry for the trouble.",
      },
      { kind: "heading", text: "Which formats and qualities are available?" },
      {
        kind: "paragraph",
        text: "Video mode offers several qualities, up to the best available. Audio mode offers common formats and bitrates. Muted mode keeps the video without sound.",
      },
      { kind: "heading", text: "What happens on iPhone or iPad?" },
      {
        kind: "paragraph",
        text: "Safari downloads the file when the link points directly to media. For an assembled file, the share sheet lets you choose “Save to Files”. The Settings page recalls this path.",
      },
      { kind: "heading", text: "What is local processing for?" },
      {
        kind: "paragraph",
        text: "It assembles video and audio in the browser, without sending files to a server for assembling. It can be Off, When needed or Always. The engine is downloaded only on first use.",
      },
      { kind: "heading", text: "Can I use another instance?" },
      {
        kind: "paragraph",
        text: "Yes, from the Advanced settings. A custom instance is a third-party service: its availability and the handling of your links are no longer controlled by Mille Megas.",
      },
      { kind: "heading", text: "Do my settings leave the device?" },
      {
        kind: "paragraph",
        text: "No. They are saved in the browser's local storage. Export creates a file that you download yourself. The Privacy page details the data that is actually processed.",
      },
      {
        kind: "links",
        items: [
          { label: "Privacy", href: "/confidentialite" },
          { label: "Community and contact", href: "/communaute" },
        ],
      },
    ],
  },
  communaute: {
    title: "Community and contact",
    description:
      "How to reach Mille Megas during the beta, and what does not exist yet as a community space.",
    intro:
      "The community has no forum, chat room or social network account yet. Those spaces do not exist today, so they are not announced.",
    blocks: [
      { kind: "heading", text: "The only open channel" },
      {
        kind: "paragraph",
        text: "For now, contact happens by email. Write to the team: a clear message with the link concerned and, if possible, a screenshot helps a lot.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Write to the team",
            href: CONTACT_URL,
            note: "Beta contact address. No other network is official.",
          },
        ],
      },
      { kind: "heading", text: "What you can report" },
      {
        kind: "list",
        items: [
          "A link that is not recognised while the service should work.",
          "An unclear error message or a translation to fix.",
          "An accessibility, contrast or keyboard navigation problem.",
          "A page or setting that misbehaves on your device.",
        ],
      },
      { kind: "heading", text: "What does not exist yet" },
      {
        kind: "list",
        items: [
          "No chat server and no forum.",
          "No social network account for the project.",
          "No donations, shop or subscription.",
          "No hosted form: only email is open.",
        ],
      },
      { kind: "heading", text: "Reply" },
      {
        kind: "paragraph",
        text: "Messages are read during the beta, but an immediate reply is not guaranteed. Do not attach large files or sensitive data: describing the problem and the link is enough.",
      },
      {
        kind: "note",
        text: "When an official community space opens, it will be announced on this page and in the changelog. No address that is not listed here is official.",
      },
    ],
  },
  "mentions-legales": {
    title: "Legal notices",
    description:
      "Simple legal notices for Mille Megas: publisher, contact, hosting, licence and personal data.",
    intro:
      "This page gathers the basic legal information. It publishes no postal address, city or country.",
    blocks: [
      { kind: "heading", text: "Publisher" },
      {
        kind: "paragraph",
        text: "Mille Megas is an independent project, published and maintained by the Mille Megas team. The site is offered for free during a beta.",
      },
      { kind: "heading", text: "Contact" },
      {
        kind: "paragraph",
        text: "For any question, use the contact address below. It is the only official channel during the beta.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Write to the team",
            href: CONTACT_URL,
            note: "Beta contact.",
          },
        ],
      },
      { kind: "heading", text: "Hosting" },
      {
        kind: "paragraph",
        text: "The site and its processing service are hosted by a technical provider. The host's contact details can be obtained on request at the contact address.",
      },
      { kind: "heading", text: "Intellectual property" },
      {
        kind: "paragraph",
        text: "Our site code is published under the AGPL-3.0 licence. The Mille Megas name, logo and texts belong to us. The processing engine is free software used unmodified; its licence and origin are listed on the dedicated pages.",
      },
      {
        kind: "links",
        items: [
          { label: "Credits and licences", href: "/credits" },
          { label: "Source code", href: "/source" },
        ],
      },
      { kind: "heading", text: "Personal data" },
      {
        kind: "paragraph",
        text: "The site asks for no account, shows no ads and uses no tracker. The requested media is not kept. The Privacy page describes the technical data needed for the service.",
      },
      {
        kind: "links",
        items: [{ label: "Privacy", href: "/confidentialite" }],
      },
      { kind: "heading", text: "Cookies and local storage" },
      {
        kind: "paragraph",
        text: "No advertising or audience-measurement cookie is set. Local storage keeps settings on the device. The service worker caches site files for offline mode, and that data stays local.",
      },
      { kind: "heading", text: "Liability" },
      {
        kind: "paragraph",
        text: "The service is provided as is, with no guarantee of availability or result. You remain responsible for respecting creators' rights and the licence of any content you fetch.",
      },
      {
        kind: "links",
        items: [{ label: "Terms of use", href: "/conditions" }],
      },
      {
        kind: "note",
        text: "Last updated: December 14, 2026. This page may change with the service; the online version is authoritative.",
      },
    ],
  },
  confidentialite: {
    title: "Privacy",
    description:
      "How Mille Megas handles data: no account, no ads, no trackers, and no content stored.",
    intro:
      "This page explains which data goes through Mille Megas. It describes the site as it works today.",
    blocks: [
      { kind: "heading", text: "No account, no ads, no trackers" },
      {
        kind: "paragraph",
        text: "Mille Megas does not ask for an account. The site shows no ads and uses no audience measurement cookie and no advertising tracker.",
      },
      { kind: "heading", text: "Data needed for the service" },
      {
        kind: "paragraph",
        text: "When you request a file, your browser sends the media address to our processing service. The service also receives technical data needed to answer: network address, browser type, date and time.",
      },
      {
        kind: "paragraph",
        text: "This data is used to process the request, protect the service against abuse and fix failures. It is not used to build an advertising profile.",
      },
      { kind: "heading", text: "What is not kept" },
      {
        kind: "paragraph",
        text: "The media itself is never saved on the server. The service only keeps, for about 90 seconds in memory, a short encrypted record with the addresses needed for the transfer. Then it is erased.",
      },
      {
        kind: "paragraph",
        text: "The site does not keep a history of your links.",
      },
      { kind: "heading", text: "Technical logs" },
      {
        kind: "paragraph",
        text: "Technical logs may be kept for security and diagnosis. They are limited, do not contain the downloaded content and are kept for a short time. They are not used for advertising.",
      },
      { kind: "heading", text: "Third-party services" },
      {
        kind: "paragraph",
        text: "When the anti-bot protection is enabled, the site loads a Cloudflare Turnstile challenge. The challenge is provided by Cloudflare and may receive technical data (network address, browser type) to check that the visitor is a person and not a robot. Cloudflare does not receive the media address. No other third-party service is contacted.",
      },
      { kind: "heading", text: "Your rights" },
      {
        kind: "paragraph",
        text: "Because the site creates no account and builds no profile, there is no user profile to access or delete. A contact method will be published before public launch for any question.",
      },
    ],
  },
  conditions: {
    title: "Terms",
    description:
      "Rules for using Mille Megas: public content, respect for creators' rights, service provided as is.",
    intro:
      "These terms explain the rules for using Mille Megas. They apply to everyone who uses the site.",
    blocks: [
      { kind: "heading", text: "The service" },
      {
        kind: "paragraph",
        text: "Mille Megas is a free tool that helps fetch a file from a public link. The service is provided as is, with no guarantee of availability or result.",
      },
      { kind: "heading", text: "Allowed use" },
      {
        kind: "paragraph",
        text: "Use Mille Megas only for public, free content, as you would with a browser. You are responsible for complying with copyright, licences and creators' rights.",
      },
      {
        kind: "list",
        items: [
          "Do not use it to bypass a payment, a private access or a technical protection.",
          "Do not use it for illegal content or to harm anyone.",
          "Credit creators when you reuse their work.",
        ],
      },
      { kind: "heading", text: "No content storage" },
      {
        kind: "paragraph",
        text: "The service does not keep media. It relays the file during the download, then the temporary record is erased.",
      },
      { kind: "heading", text: "Limits and abuse" },
      {
        kind: "paragraph",
        text: "To protect the service, we may limit the number of requests, close a service temporarily or refuse access. These limits may change without notice.",
      },
      { kind: "heading", text: "Liability" },
      {
        kind: "paragraph",
        text: "Mille Megas does not control the fetched content and cannot be held liable for how it is used. The service may be changed or stopped at any time.",
      },
      { kind: "heading", text: "Changes" },
      {
        kind: "paragraph",
        text: "These terms may change with the service. The online version is authoritative.",
      },
    ],
  },
  credits: {
    title: "Credits",
    description:
      "Mille Megas credits: original project, licences, libraries and thanks.",
    intro:
      "Mille Megas exists thanks to free software and several quality tools. This page says who to thank and under which licences.",
    blocks: [
      { kind: "heading", text: "The processing engine" },
      {
        kind: "paragraph",
        text: "The engine is the API of the cobalt project, created by imput and its contributors. We use this API unmodified, pinned to an exact commit.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Original project (cobalt)",
            href: ORIGIN_PROJECT_URL,
            external: true,
          },
          {
            label: "Exact commit in use",
            href: ENGINE_SOURCE_URL,
            external: true,
          },
          {
            label: "AGPL-3.0 licence of the engine",
            href: LICENSE_URL,
            external: true,
          },
        ],
      },
      { kind: "heading", text: "The site" },
      {
        kind: "paragraph",
        text: "The site you see is our own code. It does not reuse the original site, its design or its mascot. Our code is published under the AGPL-3.0 licence, like the engine.",
      },
      { kind: "heading", text: "Brand and mascot" },
      {
        kind: "paragraph",
        text: "The original project's name, mascot and artwork belong to their authors. Mille Megas is not an official site of the original project and does not use those elements in its brand.",
      },
      { kind: "heading", text: "Libraries" },
      {
        kind: "paragraph",
        text: "The site is built with Next.js, React and Tailwind CSS, published under the MIT licence. Thanks to their authors and to everyone who maintains these tools.",
      },
      { kind: "heading", text: "Local processing" },
      {
        kind: "paragraph",
        text: "Local processing uses FFmpeg 5.1.10 compiled to WebAssembly without GPL options: the engine is licensed under LGPL-2.1 or later. It is served by Mille Megas, loaded only on demand, and its exact build configuration is published with it.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Local engine licence (LGPL)",
            href: "https://millemegas.terravidhal.me/ffmpeg/licenses/license.txt",
            external: true,
          },
          {
            label: "Build configuration and version",
            href: "https://millemegas.terravidhal.me/ffmpeg/licenses/version.txt",
            external: true,
          },
        ],
      },
      {
        kind: "paragraph",
        text: "Thanks also to the people who test Mille Megas and report problems.",
      },
    ],
  },
  source: {
    title: "Source code",
    description:
      "The source code of the Mille Megas engine, pinned to an exact commit, as required by the AGPL-3.0 licence.",
    intro:
      "This page gives access to the processing engine code, as required by its AGPL-3.0 licence.",
    blocks: [
      { kind: "heading", text: "Unmodified engine" },
      {
        kind: "paragraph",
        text: "Mille Megas uses the API of the cobalt project without modification. The code matches the exact commit below.",
      },
      {
        kind: "links",
        items: [
          {
            label: "Exact engine commit",
            href: ENGINE_SOURCE_URL,
            external: true,
          },
          {
            label: "Original project",
            href: ORIGIN_PROJECT_URL,
            external: true,
          },
          {
            label: "Site repository",
            href: "https://github.com/terravidhal/mille-megas",
            external: true,
          },
          {
            label: "AGPL-3.0 licence",
            href: LICENSE_URL,
            external: true,
          },
        ],
      },
      { kind: "heading", text: "Our site" },
      {
        kind: "paragraph",
        text: "The site is our own code, published under AGPL-3.0. The repository is public: github.com/terravidhal/mille-megas.",
      },
      { kind: "heading", text: "Why this page" },
      {
        kind: "paragraph",
        text: "The AGPL-3.0 licence requires that people who use the software over a network can obtain the corresponding source code. This page makes that code available.",
      },
      {
        kind: "note",
        text: "No change was made to the engine for the beta.",
      },
      {
        kind: "links",
        items: [{ label: "Credits and licences", href: "/credits" }],
      },
    ],
  },
  statut: {
    title: "Service status",
    description:
      "The services open during the Mille Megas beta and those that will come later.",
    intro:
      "This page lists which services are open. It describes the planned state of the service, not a real-time measurement.",
    blocks: [
      {
        kind: "status",
        rows: [
          {
            label:
              "SoundCloud, Vimeo, Dailymotion, TikTok, Bilibili, Twitch, Pinterest, Tumblr, VK, Bluesky, Loom, Medal, Newgrounds, OK, Rutube, Snapchat, Streamable",
            state: "Open",
            tone: "open",
          },
          {
            label:
              "Instagram, X, Facebook, Reddit",
            state: "Public posts only",
            tone: "partial",
          },
          {
            label:
              "YouTube",
            state: "Paused",
            tone: "later",
          },
        ],
      },
      {
        kind: "note",
        text: "Automatic monitoring and real-time state will arrive in a later step. If something is down, try again a little later.",
      },
      { kind: "heading", text: "Why YouTube is paused" },
      {
        kind: "paragraph",
        text: "Downloads from YouTube are on hold because of restrictions on YouTube's side. This page will be updated as soon as that changes.",
      },
      { kind: "heading", text: "Private posts" },
      {
        kind: "paragraph",
        text: "Mille Megas saves posts that are open to everyone. On Instagram, X, Facebook and Reddit, some are private or limited to signed-in people: those are not available here.",
      },
      { kind: "heading", text: "If something goes wrong" },
      {
        kind: "paragraph",
        text: "If a service does not answer, the site shows a clear message. You can try another link or come back later.",
      },
    ],
  },
};

const content: Record<Locale, Record<PageSlug, PageContent>> = { fr, en };

export function getPageContent(
  locale: Locale,
  slug: PageSlug,
): PageContent {
  return content[locale][slug];
}
