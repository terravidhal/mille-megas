import type { Locale } from "./locales";

export const fr = {
  meta: {
    title: "Mille Mégas — Collez un lien, récupérez le fichier",
    description:
      "Un outil simple, sans publicité ni traceur, pour récupérer le fichier d'une vidéo ou d'un son public.",
  },
  header: {
    brand: "Mille Mégas",
    beta: "Bêta",
    languageLabel: "Langue",
    homeLabel: "Accueil",
    settingsLabel: "Réglages",
    platformsLabel: "Plateformes prises en charge",
    platformsShort: "Plateformes",
    platformsClose: "Fermer la liste des plateformes",
    queueLabel: "File de traitement",
    queueClose: "Fermer la file de traitement",
    menuLabel: "Navigation principale",
  },
  nav: {
    save: "Enregistrer",
    repair: "Réparer",
    settings: "Réglages",
    updates: "Journal",
    about: "À propos",
  },
  hero: {
    kicker: "Coller · Choisir · Récupérer",
    title: "Collez un lien, récupérez le fichier.",
    subtitle:
      "Sans publicité, sans traceur. Un outil simple pour garder une copie d'un média public.",
  },
  home: {
    tagline: "Le lien descend, le fichier reste.",
    caption: "Bêta",
    instance: "Mille Mégas",
  },
  form: {
    urlLabel: "Lien de la vidéo ou du son",
    urlPlaceholder: "Collez le lien ici",
    urlHint: "Collez l'adresse d'une vidéo ou d'un son public.",
    modeLegend: "Ce que je veux récupérer",
    modes: {
      auto: { label: "Auto", hint: "Le meilleur choix" },
      audio: { label: "Audio", hint: "Le son seulement" },
      mute: { label: "Muet", hint: "La vidéo sans le son" },
    },
    qualityLabel: "Qualité vidéo",
    quality: {
      max: "La meilleure disponible",
      "2160": "2160p",
      "1440": "1440p",
      "1080": "1080p",
      "720": "720p",
      "480": "480p",
      "360": "360p",
      "240": "240p",
      "144": "144p",
    },
    formatLabel: "Format audio",
    format: {
      best: "Le meilleur disponible",
      mp3: "MP3",
      ogg: "OGG",
      wav: "WAV",
      opus: "Opus",
    },
    bitrateLabel: "Débit audio",
    bitrate: {
      "320": "320 kbps",
      "256": "256 kbps",
      "128": "128 kbps",
      "96": "96 kbps",
      "64": "64 kbps",
      "8": "8 kbps",
    },
    submit: "Récupérer le fichier",
    submitting: "Récupération…",
    retry: "Réessayer",
    ready: "Fichier prêt",
    clear: "Effacer le lien",
    paste: "Coller",
    pasteHint: "Lit le presse-papiers et lance la récupération.",
    clipboardEmpty: "Le presse-papiers est vide.",
    clipboardUnavailable:
      "Impossible de lire le presse-papiers. Collez le lien dans le champ.",
    stateLabel: "État de la demande",
    state: {
      idle: "Prêt",
      loading: "En cours",
      success: "Terminé",
      error: "À corriger",
    },
  },
  batch: {
    open: "Plusieurs liens",
    close: "Un seul lien",
    label: "Liens à récupérer",
    placeholder: "Un lien par ligne, 10 au maximum",
    submit: "Récupérer les fichiers",
    none: "Aucun lien trouvé. Collez un lien par ligne.",
    title: "Vos fichiers",
    progress: "{done} sur {total} traités",
    dropped: "Les 10 premiers liens sont traités. Les autres sont à coller ensuite.",
    waiting: "En attente",
    loading: "Récupération…",
    files: "{count} fichiers",
    unsupported: "Ce site n'est pas pris en charge.",
    failed: "Récupération impossible.",
    download: "Télécharger {name}",
    all: "Tout télécharger",
    allRunning: "Téléchargement {index} sur {total}",
    allHint: "Votre navigateur peut demander l'autorisation d'enregistrer plusieurs fichiers.",
  },
  shortcuts: {
    open: "Afficher les raccourcis clavier",
    title: "Raccourcis clavier",
    intro: "Utilisez ces raccourcis quand vous n'écrivez pas dans un champ.",
    hint:
      "Astuce : / pour le champ, Entrée pour lancer, D pour télécharger, ? pour cette aide.",
    focus: "Aller au champ du lien",
    launch: "Lancer la récupération",
    download: "Télécharger le fichier prêt",
    clear: "Effacer et revenir à zéro",
    help: "Afficher cette aide",
    close: "Fermer",
    keys: {
      focus: "/",
      launch: "Entrée",
      download: "D",
      clear: "Échap",
      help: "?",
    },
  },
  update: {
    title: "Une nouvelle version est disponible",
    message: "Rechargez la page pour utiliser la dernière version du site.",
    reload: "Recharger",
    dismiss: "Plus tard",
  },
  states: {
    loadingTitle: "Un instant…",
    loadingMessage:
      "On prépare votre fichier. Cela peut prendre quelques secondes.",
    successTitle: "Votre fichier est prêt",
    successMessage: "Cliquez sur le bouton pour l'enregistrer.",
    download: "Télécharger le fichier",
    size: "Taille : {size}",
    sizeAbout: "Taille : environ {size}",
    lighter: "Chercher une version plus légère",
    lighterLoading: "Recherche…",
    lighterReady: "Version légère",
    lighterNone: "Cette vidéo n'existe pas en version plus légère.",
    copyLink: "Copier le lien",
    copied: "Lien copié",
    copyFailed: "Impossible de copier le lien.",
    newLink: "Récupérer un autre lien",
    redirectNote: "Ce fichier est servi directement par le service d'origine.",
    localTitle: "Ce lien demande un assemblage",
    localMessage:
      "Ce média doit être assemblé dans votre navigateur. Activez le traitement local dans les réglages, ou essayez le mode Audio.",
    localAction: "Ouvrir les réglages",
    localResultNote:
      "Ce fichier a été assemblé dans votre navigateur. Rien n'a été envoyé à un serveur.",
    cancelledTitle: "Traitement annulé",
    cancelledMessage: "Le traitement local a été interrompu.",
    localGifTitle: "Conversion GIF locale impossible",
    localGifMessage:
      "Le moteur local ne convertit pas les GIF. Désactivez le traitement local pour laisser le serveur s'en charger.",
    localTooLargeTitle: "Fichier trop gros",
    localTooLargeMessage:
      "Ce média dépasse la limite du traitement local (1,5 Go). Désactivez le traitement local ou essayez le mode Audio.",
    localEngineFailedTitle: "Moteur local indisponible",
    localEngineFailedMessage:
      "Le moteur n'a pas pu se charger. Vérifiez votre connexion, rechargez la page, ou désactivez le traitement local.",
    localDownloadFailedTitle: "Téléchargement interrompu",
    localDownloadFailedMessage:
      "Impossible de récupérer le média pour le traiter localement. Réessayez ou désactivez le traitement local.",
    localUnsupportedTitle: "Assemblage local impossible",
    localUnsupportedMessage:
      "Ce média demande une opération que le moteur local ne sait pas faire. Désactivez le traitement local pour laisser le serveur s'en occuper.",
    save: {
      download: "Télécharger le fichier",
      share: "Partager le fichier",
      copy: "Copier le lien",
      ask: "Choisir comment enregistrer",
      shared: "Fichier partagé",
      copied: "Lien copié",
      failed: "L'enregistrement a échoué. Essayez une autre méthode.",
      cancelled: "Partage annulé.",
      shareNote:
        "Le partage utilise le menu du système. Le lien du fichier reste valable environ 90 secondes.",
    },
    saveDialog: {
      title: "Comment enregistrer ?",
      intro: "Choisissez ce qui convient à cet appareil.",
      download: "Télécharger",
      downloadHint: "Enregistre le fichier dans l'appareil.",
      share: "Partager",
      shareHint: "Ouvre le menu de partage du système.",
      copy: "Copier le lien",
      copyHint: "Copie l'adresse du fichier, à coller ailleurs.",
      close: "Annuler",
      iosTitle: "Enregistrer sur iPhone ou iPad",
      iosSteps: [
        "Touchez Partager : la feuille de partage iOS s'ouvre.",
        "Choisissez « Enregistrer dans Fichiers » ou l'application voulue.",
        "Si le menu n'apparaît pas, copiez le lien puis ouvrez-le dans Safari : le fichier se télécharge dans Téléchargements.",
      ],
      iosLargeNote:
        "Le partage iOS est limité pour les gros fichiers ; dans ce cas, téléchargez directement le fichier.",
    },
  },
  picker: {
    title: "Plusieurs médias dans ce lien",
    intro:
      "Ce lien contient {count} médias. Choisissez celui que vous voulez garder.",
    itemLabel: "Enregistrer le média {index}",
    downloadAudio: "Télécharger le son",
    audioNote: "Le son de ce lien est aussi disponible séparément.",
    done: "J'ai terminé",
  },
  queue: {
    title: "File de traitement",
    beta: "BÊTA",
    emptyTitle: "Rien pour l'instant",
    emptyMessage: "Collez un lien pour commencer.",
    clear: "Effacer les terminés",
    loading: "En cours",
    success: "Terminé",
    error: "Échec",
    notice: "À vérifier",
    cancelled: "Annulé",
    cancel: "Annuler",
    remove: "Retirer",
    stageDownload: "Téléchargement",
    stageEngine: "Chargement du moteur",
    stageProcess: "Traitement",
    open: "Ouverte",
    close: "Fermer",
  },
  services: {
    title: "Plateformes prises en charge",
    note: "YouTube est en pause pour le moment.",
    soon: "En pause",
    publicOnly: "Publications publiques",
    open: "Ouvert",
    names: {
      bilibili: "Bilibili",
      bluesky: "Bluesky",
      dailymotion: "Dailymotion",
      facebook: "Facebook",
      instagram: "Instagram",
      loom: "Loom",
      medal: "Medal",
      newgrounds: "Newgrounds",
      okru: "OK",
      pinterest: "Pinterest",
      reddit: "Reddit",
      rutube: "Rutube",
      snapchat: "Snapchat",
      soundcloud: "SoundCloud",
      streamable: "Streamable",
      tiktok: "TikTok",
      tumblr: "Tumblr",
      twitch: "Twitch",
      twitter: "X (Twitter)",
      vimeo: "Vimeo",
      vk: "VK",
      youtube: "YouTube",
    },
  },
  errors: {
    emptyTitle: "Aucun lien",
    emptyMessage: "Collez d'abord l'adresse d'une vidéo ou d'un son.",
    invalidTitle: "Lien invalide",
    invalidMessage:
      "Ce texte ne ressemble pas à un lien http(s). Vérifiez l'adresse et réessayez.",
    unsupportedTitle: "Lien non reconnu",
    unsupportedMessage:
      "Ce service ou ce lien n'est pas reconnu. Essayez un lien d'un service ouvert.",
    serviceClosedTitle: "{service} est en pause",
    serviceClosedUnknownTitle: "Cette plateforme est en pause",
    serviceClosedMessage:
      "Cette plateforme est suspendue pour le moment. Nous sommes désolés pour la gêne occasionnée.",
    publicOnlyTitle: "Publication non accessible",
    publicOnlyMessage:
      "Nous n'avons pas pu accéder à cette publication {service}. Elle est peut-être privée ou réservée aux personnes connectées. Vérifiez le lien ou réessayez dans quelques instants.",
    statusAction: "Voir l'état des plateformes",
    audioUnsupportedTitle: "Audio indisponible",
    audioUnsupportedMessage:
      "Ce service ne permet pas de récupérer seulement le son. Essayez le mode vidéo.",
    networkTitle: "API injoignable",
    networkMessage:
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    timeoutTitle: "Trop lent",
    timeoutMessage:
      "Le serveur met trop de temps à répondre. Réessayez dans quelques secondes.",
    rateTitle: "Trop de demandes",
    rateMessage:
      "Trop de demandes en peu de temps. Réessayez dans {limit} secondes.",
    authTitle: "Accès refusé",
    authMessage:
      "Le serveur a refusé la demande. Rechargez la page et réessayez.",
    authTurnstileTitle: "Vérification anti-robot",
    authTurnstileMessage:
      "Le défi anti-robot n'a pas abouti. Il se relance tout seul : réessayez dans un instant. Si cela continue, rechargez la page et autorisez challenges.cloudflare.com.",
    authSessionTitle: "Vérification expirée",
    authSessionMessage:
      "Votre vérification a expiré ou a été refusée. Réessayez : un nouveau défi se lance automatiquement.",
    authUnavailableTitle: "Vérification indisponible",
    authUnavailableMessage:
      "Le script de vérification n'a pas pu se charger. Vérifiez votre connexion, autorisez challenges.cloudflare.com, puis rechargez la page.",
    authNotConfiguredTitle: "Protection non configurée",
    authNotConfiguredMessage:
      "La vérification d'accès n'est pas encore prête sur le serveur. Réessayez plus tard.",
    contentTitle: "Contenu indisponible",
    contentMessage:
      "Ce média est privé, réservé, trop ancien ou interdit dans votre région. Essayez un autre lien.",
    liveTitle: "Diffusion en direct",
    liveMessage:
      "Ce média est encore en direct, on ne peut pas le récupérer. Attendez la fin de la diffusion et réessayez.",
    privateVideoTitle: "Vidéo privée",
    privateVideoMessage:
      "Cette vidéo est privée. Changez sa visibilité ou choisissez un autre lien.",
    ageVideoTitle: "Vidéo réservée aux adultes",
    ageVideoMessage:
      "Cette vidéo a une limite d'âge et ne peut pas être récupérée sans compte. Essayez un autre lien.",
    regionVideoTitle: "Vidéo bloquée dans une région",
    regionVideoMessage:
      "Cette vidéo est bloquée dans la région du serveur. Essayez un autre lien.",
    regionTitle: "Contenu bloqué dans une région",
    regionMessage:
      "Ce contenu est bloqué dans la région du serveur. Essayez un autre lien.",
    paidTitle: "Contenu payant",
    paidMessage:
      "Ce contenu demande un achat. On ne peut pas récupérer un contenu payant.",
    notFoundTitle: "Média introuvable",
    notFoundMessage:
      "Ce média n'existe pas ou n'est plus accessible. Vérifiez le lien et réessayez.",
    postPrivateTitle: "Compte privé",
    postPrivateMessage:
      "Cette publication vient d'un compte privé. Essayez un autre lien.",
    postAgeTitle: "Publication réservée aux adultes",
    postAgeMessage:
      "Cette publication a une limite d'âge et ne peut pas être récupérée sans compte. Essayez un autre lien.",
    youtubeClosedTitle: "YouTube est en pause",
    youtubeClosedMessage:
      "Le téléchargement depuis YouTube est suspendu pour le moment, en raison de restrictions du côté de YouTube. Nous sommes désolés pour la gêne occasionnée.",
    youtubeDrmTitle: "Vidéo protégée",
    youtubeDrmMessage:
      "Cette vidéo YouTube est protégée par un verrou numérique. Essayez une autre vidéo.",
    soundcloudDrmTitle: "Titre protégé",
    soundcloudDrmMessage:
      "Ce titre SoundCloud est probablement protégé par un verrou numérique. Essayez un autre titre.",
    emptyMediaTitle: "Aucun média trouvé",
    emptyMediaMessage:
      "Aucun fichier récupérable n'a été trouvé à cette adresse. Vérifiez le lien et réessayez.",
    shortLinkTitle: "Lien raccourci illisible",
    shortLinkMessage:
      "Ce lien raccourci n'a pas pu être résolu. Ouvrez-le dans le navigateur pour obtenir l'adresse complète, puis réessayez.",
    serviceBusyTitle: "Service saturé",
    serviceBusyMessage:
      "Le service d'origine limite les demandes pour le moment. Réessayez dans quelques secondes.",
    capacityTitle: "Serveur occupé",
    capacityMessage:
      "Le serveur traite déjà beaucoup de demandes. Réessayez dans quelques instants.",
    outdatedTitle: "Mise à jour nécessaire",
    outdatedMessage:
      "La réponse du serveur n'est plus compatible avec cette page. Rechargez la page et réessayez.",
    tooLongTitle: "Média trop long",
    tooLongMessage:
      "Ce média dépasse la limite de {limit} minutes. Essayez un média plus court.",
    serviceTemporaryTitle: "Service momentanément indisponible",
    serviceTemporaryMessage:
      "Le service d'origine n'a pas répondu correctement. Réessayez dans quelques minutes.",
    httpTitle: "Erreur du serveur",
    httpMessage:
      "Le serveur a renvoyé une erreur. Réessayez dans quelques instants.",
    parseTitle: "Réponse inattendue",
    parseMessage: "Le serveur a renvoyé une réponse illisible. Réessayez.",
    genericTitle: "Ça n'a pas marché",
    genericMessage:
      "Une erreur est survenue. Réessayez dans quelques secondes.",
  },
  footer: {
    note: "Sans publicité, sans traceur, sans stockage du contenu.",
    engine: "Moteur : API cobalt, non modifiée, sous licence AGPL-3.0.",
    termsBefore: "En continuant, vous acceptez les ",
    termsLink: "conditions d'utilisation",
    termsAfter: ".",
    pagesLabel: "Le site",
    resourcesLabel: "Ressources",
    pages: {
      journal: "Journal des versions",
      faq: "FAQ",
      community: "Communauté et contact",
      legal: "Mentions légales",
      about: "À propos",
      privacy: "Confidentialité",
      terms: "Conditions",
      credits: "Crédits",
    },
    resources: {
      source: "Code source",
      status: "Statut des services",
      origin: "Projet d'origine",
      engineSource: "Code du moteur",
      technical: "Infos techniques",
    },
  },
  a11y: {
    status: "État de la demande",
    result: "Résultat",
    skipToContent: "Aller au contenu",
  },
  notFound: {
    kicker: "Erreur 404",
    title: "Page introuvable",
    message:
      "Le lien est peut-être incomplet, ou la page a été déplacée. Vérifiez l'adresse et réessayez.",
    backHome: "Revenir à l'accueil",
  },
  settings: {
    kicker: "Sur cet appareil",
    title: "Réglages",
    intro:
      "Choisissez comment Mille Mégas se comporte sur cet appareil. Tout est enregistré dans votre navigateur.",
    saved: "Réglages enregistrés",
    savedHint: "Ils restent sur cet appareil.",
    sectionsLabel: "Sections des réglages",
    sections: {
      appearance: "Apparence",
      accessibility: "Accessibilité",
      video: "Vidéo",
      audio: "Audio",
      metadata: "Métadonnées",
      saving: "Enregistrement",
      subtitles: "Sous-titres",
      processing: "Traitement local",
      advanced: "Avancé",
    },
    appearanceTitle: "Apparence",
    appearanceHint:
      "Choisissez le thème plat clair, blanc et gris, ou le thème sombre. Automatique suit le réglage de votre appareil.",
    themeTitle: "Thème",
    themeHint:
      "Le choix reste sur cet appareil. Automatique suit le thème du système, sans flash au chargement.",
    themeAuto: "Automatique",
    themeLight: "Clair",
    themeDark: "Sombre",
    languageTitle: "Langue",
    languageHint:
      "La langue du site suit l'adresse. Votre choix est mémorisé ici.",
    languageNames: {
      fr: "Français",
      en: "English",
    },
    accessibilityTitle: "Accessibilité",
    reduceMotionTitle: "Réduire les animations",
    reduceMotionHint:
      "Atténue les mouvements et les transitions. Le réglage de votre système reste respecté.",
    reduceTransparencyTitle: "Réduire la transparence",
    reduceTransparencyHint:
      "Rend les surfaces opaques et retire les motifs de fond.",
    hapticsTitle: "Retour haptique",
    hapticsHint:
      "Une courte vibration confirme la fin d'une récupération, quand l'appareil le permet. Coupez-la ici si elle vous gêne.",
    autoOpenQueueTitle: "Ouvrir la file automatiquement",
    autoOpenQueueHint:
      "Ouvre le panneau de la file dès qu'une demande démarre. Désactivé, la file reste accessible par le bouton en haut.",
    videoTitle: "Vidéo",
    videoQualityTitle: "Qualité préférée",
    videoQualityHint:
      "La qualité choisie au lancement d'une récupération vidéo.",
    qualityMax: "Max",
    videoGifTitle: "Convertir les GIF sur X",
    videoGifHint:
      "Transforme les GIF animés de X (Twitter) en fichier GIF. Désactivez pour garder la vidéo d'origine.",
    videoCodecTitle: "Codec préféré",
    videoCodecHint:
      "Utilisé par YouTube quand il rouvrira. H.264 est le plus compatible ; AV1 et VP9 offrent une meilleure qualité.",
    videoContainerTitle: "Conteneur préféré",
    videoContainerHint:
      "Utilisé par YouTube quand il rouvrira. Auto suit le codec choisi.",
    videoAllowH265Title: "Autoriser le H.265",
    videoAllowH265Hint:
      "Utilisé par TikTok. Meilleure qualité, moins compatible.",
    codecNames: {
      h264: "H.264",
      av1: "AV1",
      vp9: "VP9",
    },
    containerNames: {
      auto: "Auto",
      mp4: "MP4",
      webm: "WebM",
      mkv: "MKV",
    },
    videoAdvancedUnavailable:
      "Le codec et le conteneur restent cachés tant que YouTube est fermé : aucun service ouvert ne les utilise.",
    audioTitle: "Audio",
    audioFormatTitle: "Format préféré",
    formatBest: "Meilleur",
    audioFormatHint:
      "Le format choisi au lancement d'une récupération audio.",
    audioBitrateTitle: "Débit préféré",
    audioBitrateHint: "Le débit choisi pour les formats compressés.",
    audioBitrateUnavailable:
      "Ce format garde son débit d'origine ; le débit ne s'applique pas.",
    audioBetterAudioTitle: "Meilleur audio (YouTube)",
    audioBetterAudioHint:
      "Utilisé pour les récupérations audio de YouTube quand il rouvrira. Le service peut ne pas le proposer.",
    metadataTitle: "Métadonnées",
    metadataEnabledTitle: "Conserver les métadonnées",
    metadataEnabledHint:
      "Titre, artiste et pochette audio ajoutés au fichier quand ils existent. Désactivez pour les retirer.",
    saveTitle: "Enregistrement",
    saveMethodTitle: "Méthode préférée",
    saveMethodHint:
      "Ce que fait le bouton principal quand le fichier est prêt.",
    saveMethods: {
      ask: { label: "Demander", hint: "Ouvre un choix à chaque fichier." },
      download: {
        label: "Télécharger",
        hint: "Enregistre le fichier directement.",
      },
      share: { label: "Partager", hint: "Ouvre le menu de partage du système." },
      copy: { label: "Copier le lien", hint: "Copie l'adresse du fichier." },
    },
    saveFallbackNote:
      "Si la méthode n'est pas disponible sur cet appareil, un choix s'ouvre à la place.",
    alwaysProxyTitle: "Tunnel systématique",
    alwaysProxyHint:
      "Fait passer tous les fichiers par le serveur : votre adresse IP et les restrictions de votre réseau ne sont plus exposées, et les noms de fichiers restent lisibles.",
    filenameTitle: "Nom du fichier",
    filenameStyleTitle: "Style du nom",
    filenameStyleHint:
      "Le serveur applique ce style quand le service le permet.",
    filenameStyles: {
      classic: {
        label: "Classique",
        hint: "Service et identifiant, sans le titre.",
      },
      basic: { label: "Simple", hint: "Titre et qualité." },
      pretty: { label: "Lisible", hint: "Titre, qualité et service." },
      nerdy: {
        label: "Technique",
        hint: "Titre, qualité, service et identifiant.",
      },
    },
    filenamePreviewVideo: "Aperçu vidéo",
    filenamePreviewAudio: "Aperçu audio",
    filenamePreviewTitle: "Exemple de média",
    filenamePreviewAuthor: "Auteur",
    subtitlesTitle: "Sous-titres",
    subtitlesLangTitle: "Langue des sous-titres",
    subtitlesHint:
      "Ajoute les sous-titres dans cette langue quand le service les propose. Ils ne s'appliquent qu'aux vidéos.",
    subtitlesNone: "Aucun sous-titre",
    subtitlesUnavailableNote:
      "Certains services n'ont qu'une piste : elle est utilisée si vous avez choisi une langue.",
    advancedTitle: "Avancé",
    advancedHint:
      "Ces réglages changent le fonctionnement du site. Utilisez-les avec prudence.",
    processingTitle: "Traitement local",
    processingHint:
      "Le navigateur peut assembler la vidéo et le son, changer le conteneur ou extraire l'audio lui-même, au lieu de demander au serveur de le faire.",
    processingModeTitle: "Quand utiliser le traitement local",
    processingModes: {
      disabled: {
        label: "Désactivé",
        hint: "Le serveur assemble et prépare le fichier. C'est le comportement le plus simple.",
      },
      preferred: {
        label: "Si nécessaire",
        hint: "Le navigateur traite les médias qui demandent un assemblage, et laisse le reste au serveur.",
      },
      forced: {
        label: "Toujours",
        hint: "Toute demande qui peut être traitée localement le sera. Les autres fichiers passent quand même par le serveur.",
      },
    },
    processingEngineNote:
      "Le moteur ffmpeg (environ 16 Mo, LGPL, servi par Mille Mégas) n'est téléchargé qu'au premier traitement local, puis libéré après une minute d'inactivité. Vos fichiers restent dans l'onglet : rien n'est envoyé pour l'assemblage.",
    processingLimits:
      "Le moteur local assemble vidéo et audio, répare un fichier et extrait l'audio. La conversion GIF reste côté serveur. Au-delà d'environ 1,5 Go, la mémoire du navigateur peut manquer.",
    processingDeviceNote:
      "Sur Android avec Chrome, la mémoire peut manquer sur les gros fichiers : commencez par « Si nécessaire ».",
    processingRepairLink: "Ouvrir l'outil Réparer",
    instanceTitle: "Instance personnalisée",
    instanceHint:
      "Par défaut, les demandes passent par Mille Mégas. Vous pouvez les envoyer à une autre instance compatible avec l'API cobalt.",
    customInstanceTitle: "Utiliser une instance personnalisée",
    customInstanceHint:
      "Toutes les demandes partiront directement de votre navigateur vers cette adresse, sans passer par notre serveur.",
    instanceUrlTitle: "Adresse de l'instance",
    instanceUrlPlaceholder: "https://exemple.org",
    instanceUrlInvalid:
      "Adresse invalide : indiquez une adresse http(s) complète.",
    instanceUrlEmpty: "Indiquez l'adresse de l'instance.",
    accessKeySwitchTitle: "Utiliser une clé d'accès",
    accessKeySwitchHint:
      "Ajoute la clé à chaque demande. Nécessaire seulement si l'instance la réclame.",
    accessKeyValueTitle: "Clé",
    accessKeyPlaceholder: "Collez la clé fournie par l'instance",
    accessKeyInfo:
      "La clé reste sur cet appareil et n'est jamais envoyée à Mille Mégas.",
    instanceWarning:
      "Avertissement : une instance personnalisée est un service tiers. Sa disponibilité, sa sécurité et le traitement de vos liens ne dépendent pas de Mille Mégas. N'utilisez qu'une instance que vous connaissez et en qui vous avez confiance. Certaines instances refusent les demandes venant d'un autre site (CORS) ; dans ce cas, l'adresse ne répondra pas.",
    dataTitle: "Données des réglages",
    dataHint:
      "Exportez vos réglages dans un fichier, importez-les ailleurs, ou repartez de zéro.",
    exportKeyNote:
      "L'export contient la clé d'accès si elle est activée.",
    import: "Importer",
    export: "Exporter",
    reset: "Réinitialiser",
    resetConfirm: "Réinitialiser tous les réglages ?",
    resetConfirmHint:
      "Les préférences de cet appareil reviendront aux valeurs par défaut.",
    clearCache: "Vider le cache",
    clearCacheConfirm: "Vider le cache et les réglages ?",
    clearCacheConfirmHint:
      "Efface les réglages enregistrés et les fichiers mis en cache par le site sur cet appareil.",
    confirm: "Confirmer",
    cancel: "Annuler",
    imported: "Réglages importés",
    importedHint: "Ils sont appliqués à cet appareil.",
    importFailedEmpty: "Le fichier est vide.",
    importFailedJson: "Ce fichier n'est pas un JSON valide.",
    importFailedShape: "Ce fichier ne contient pas des réglages Mille Mégas.",
    importFailedVersion: "Ce fichier vient d'une version plus récente du site.",
    exported: "Réglages exportés",
    exportedHint: "Le fichier a été téléchargé.",
    resetDone: "Réglages réinitialisés",
    cacheCleared: "Cache vidé",
    technicalLink: "Voir les infos techniques",
    technicalHint: "Version, adresse de l'API, navigateur et réglages actifs.",
    storageNote:
      "Aucun compte, aucun serveur : ces réglages ne quittent pas ce navigateur.",
  },
  technical: {
    title: "Infos techniques",
    intro:
      "Ce que cette page sait de votre navigateur et des réglages actifs. Rien n'est envoyé : tout est calculé sur cet appareil.",
    versionTitle: "Version",
    appVersion: "Version du site",
    serverVersion: "Version du serveur",
    unknown: "Inconnue",
    apiTitle: "API",
    apiBase: "Adresse utilisée",
    apiMode: "Mode",
    apiModeProxy: "Via Mille Mégas",
    apiModeCustom: "Instance personnalisée",
    apiKey: "Clé d'accès",
    apiKeyOn: "Utilisée",
    apiKeyOff: "Non",
    browserTitle: "Navigateur",
    userAgent: "Identifiant",
    language: "Langue",
    languages: "Langues acceptées",
    platform: "Plateforme",
    screen: "Écran",
    online: "En ligne",
    yes: "Oui",
    no: "Non",
    capabilitiesTitle: "Capacités",
    share: "Partage système",
    copy: "Copie dans le presse-papiers",
    download: "Téléchargement direct",
    haptics: "Vibration",
    storage: "Stockage local",
    standalone: "Application installée",
    settingsTitle: "Réglages actifs",
    settingsHint:
      "Valeurs enregistrées sur cet appareil, exportables depuis la section Avancé.",
    copyAction: "Copier",
    copied: "Copié",
    copyFailed: "Copie impossible",
    refresh: "Actualiser",
  },
};

export type Messages = typeof fr;

export const en: Messages = {
  meta: {
    title: "Mille Megas — Paste a link, get the file",
    description:
      "A simple tool, with no ads and no trackers, to save the file from a public video or audio link.",
  },
  header: {
    brand: "Mille Megas",
    beta: "Beta",
    languageLabel: "Language",
    homeLabel: "Home",
    settingsLabel: "Settings",
    platformsLabel: "Supported platforms",
    platformsShort: "Platforms",
    platformsClose: "Close the platform list",
    queueLabel: "Processing queue",
    queueClose: "Close the processing queue",
    menuLabel: "Main navigation",
  },
  nav: {
    save: "Save",
    repair: "Repair",
    settings: "Settings",
    updates: "Changelog",
    about: "About",
  },
  hero: {
    kicker: "Paste · Choose · Fetch",
    title: "Paste a link, get the file.",
    subtitle:
      "No ads, no trackers. A simple tool to keep a copy of public media.",
  },
  home: {
    tagline: "The link drops, the file stays.",
    caption: "Beta",
    instance: "Mille Megas",
  },
  form: {
    urlLabel: "Video or audio link",
    urlPlaceholder: "Paste the link here",
    urlHint: "Paste the address of a public video or audio link.",
    modeLegend: "What I want to fetch",
    modes: {
      auto: { label: "Auto", hint: "Best available" },
      audio: { label: "Audio", hint: "Sound only" },
      mute: { label: "Muted", hint: "Video without sound" },
    },
    qualityLabel: "Video quality",
    quality: {
      max: "Best available",
      "2160": "2160p",
      "1440": "1440p",
      "1080": "1080p",
      "720": "720p",
      "480": "480p",
      "360": "360p",
      "240": "240p",
      "144": "144p",
    },
    formatLabel: "Audio format",
    format: {
      best: "Best available",
      mp3: "MP3",
      ogg: "OGG",
      wav: "WAV",
      opus: "Opus",
    },
    bitrateLabel: "Audio bitrate",
    bitrate: {
      "320": "320 kbps",
      "256": "256 kbps",
      "128": "128 kbps",
      "96": "96 kbps",
      "64": "64 kbps",
      "8": "8 kbps",
    },
    submit: "Fetch the file",
    submitting: "Fetching…",
    retry: "Try again",
    ready: "File ready",
    clear: "Clear the link",
    paste: "Paste",
    pasteHint: "Reads the clipboard and starts the fetch.",
    clipboardEmpty: "The clipboard is empty.",
    clipboardUnavailable:
      "Could not read the clipboard. Paste the link into the field.",
    stateLabel: "Request status",
    state: {
      idle: "Ready",
      loading: "In progress",
      success: "Done",
      error: "Needs attention",
    },
  },
  batch: {
    open: "Several links",
    close: "One link",
    label: "Links to fetch",
    placeholder: "One link per line, 10 at most",
    submit: "Fetch the files",
    none: "No link found. Paste one link per line.",
    title: "Your files",
    progress: "{done} of {total} done",
    dropped: "The first 10 links are handled. Paste the others afterwards.",
    waiting: "Waiting",
    loading: "Fetching…",
    files: "{count} files",
    unsupported: "This site is not supported.",
    failed: "Could not fetch this link.",
    download: "Download {name}",
    all: "Download all",
    allRunning: "Downloading {index} of {total}",
    allHint: "Your browser may ask for permission to save several files.",
  },
  shortcuts: {
    open: "Show keyboard shortcuts",
    title: "Keyboard shortcuts",
    intro: "Use these shortcuts when you are not typing in a field.",
    hint:
      "Tip: / for the field, Enter to start, D to download, ? for this help.",
    focus: "Focus the link field",
    launch: "Start the fetch",
    download: "Download the ready file",
    clear: "Clear and start over",
    help: "Show this help",
    close: "Close",
    keys: {
      focus: "/",
      launch: "Enter",
      download: "D",
      clear: "Esc",
      help: "?",
    },
  },
  update: {
    title: "A new version is available",
    message: "Reload the page to use the latest version of the site.",
    reload: "Reload",
    dismiss: "Later",
  },
  states: {
    loadingTitle: "One moment…",
    loadingMessage:
      "We are preparing your file. This can take a few seconds.",
    successTitle: "Your file is ready",
    successMessage: "Click the button to save it.",
    download: "Download the file",
    size: "Size: {size}",
    sizeAbout: "Size: about {size}",
    lighter: "Look for a lighter version",
    lighterLoading: "Looking…",
    lighterReady: "Lighter version",
    lighterNone: "This video has no lighter version.",
    copyLink: "Copy link",
    copied: "Link copied",
    copyFailed: "Could not copy the link.",
    newLink: "Fetch another link",
    redirectNote: "This file is served directly by the origin service.",
    localTitle: "This link needs assembling",
    localMessage:
      "This media has to be assembled in your browser. Turn on local processing in the settings, or try the Audio mode.",
    localAction: "Open settings",
    localResultNote:
      "This file was assembled in your browser. Nothing was sent to a server.",
    cancelledTitle: "Processing cancelled",
    cancelledMessage: "Local processing was stopped.",
    localGifTitle: "Local GIF conversion is unavailable",
    localGifMessage:
      "The local engine does not convert GIFs. Turn off local processing to let the server handle it.",
    localTooLargeTitle: "File too large",
    localTooLargeMessage:
      "This media is over the local processing limit (1.5 GB). Turn off local processing or try the Audio mode.",
    localEngineFailedTitle: "Local engine unavailable",
    localEngineFailedMessage:
      "The engine could not load. Check your connection, reload the page, or turn off local processing.",
    localDownloadFailedTitle: "Download interrupted",
    localDownloadFailedMessage:
      "The media could not be fetched for local processing. Try again or turn off local processing.",
    localUnsupportedTitle: "Local assembling is unavailable",
    localUnsupportedMessage:
      "This media needs an operation the local engine cannot do. Turn off local processing to let the server handle it.",
    save: {
      download: "Download the file",
      share: "Share the file",
      copy: "Copy link",
      ask: "Choose how to save",
      shared: "File shared",
      copied: "Link copied",
      failed: "Saving failed. Try another method.",
      cancelled: "Sharing cancelled.",
      shareNote:
        "Sharing uses the system menu. The file link stays valid for about 90 seconds.",
    },
    saveDialog: {
      title: "How do you want to save it?",
      intro: "Choose what works on this device.",
      download: "Download",
      downloadHint: "Saves the file on the device.",
      share: "Share",
      shareHint: "Opens the system share menu.",
      copy: "Copy link",
      copyHint: "Copies the file address to paste elsewhere.",
      close: "Cancel",
      iosTitle: "Save on iPhone or iPad",
      iosSteps: [
        "Tap Share to open the iOS share sheet.",
        "Choose “Save to Files” or the app you want.",
        "If the menu does not appear, copy the link and open it in Safari: the file then downloads to Downloads.",
      ],
      iosLargeNote:
        "iOS sharing is limited for large files; in that case, download the file directly.",
    },
  },
  picker: {
    title: "Several media in this link",
    intro:
      "This link contains {count} media items. Choose the one you want to keep.",
    itemLabel: "Save media {index}",
    downloadAudio: "Download the audio",
    audioNote: "The audio from this link is also available on its own.",
    done: "I'm done",
  },
  queue: {
    title: "Processing queue",
    beta: "BETA",
    emptyTitle: "Nothing here yet",
    emptyMessage: "Paste a link to get started.",
    clear: "Clear finished",
    loading: "In progress",
    success: "Done",
    error: "Failed",
    notice: "Needs a look",
    cancelled: "Cancelled",
    cancel: "Cancel",
    remove: "Remove",
    stageDownload: "Downloading",
    stageEngine: "Loading the engine",
    stageProcess: "Processing",
    open: "Open",
    close: "Close",
  },
  services: {
    title: "Supported platforms",
    note: "YouTube is paused for now.",
    soon: "Paused",
    publicOnly: "Public posts",
    open: "Open",
    names: {
      bilibili: "Bilibili",
      bluesky: "Bluesky",
      dailymotion: "Dailymotion",
      facebook: "Facebook",
      instagram: "Instagram",
      loom: "Loom",
      medal: "Medal",
      newgrounds: "Newgrounds",
      okru: "OK",
      pinterest: "Pinterest",
      reddit: "Reddit",
      rutube: "Rutube",
      snapchat: "Snapchat",
      soundcloud: "SoundCloud",
      streamable: "Streamable",
      tiktok: "TikTok",
      tumblr: "Tumblr",
      twitch: "Twitch",
      twitter: "X (Twitter)",
      vimeo: "Vimeo",
      vk: "VK",
      youtube: "YouTube",
    },
  },
  errors: {
    emptyTitle: "No link",
    emptyMessage: "Paste the address of a video or audio link first.",
    invalidTitle: "Invalid link",
    invalidMessage:
      "This does not look like an http(s) link. Check the address and try again.",
    unsupportedTitle: "Link not recognised",
    unsupportedMessage:
      "This service or link is not recognised. Try a link from an open service.",
    serviceClosedTitle: "{service} is paused",
    serviceClosedUnknownTitle: "This platform is paused",
    serviceClosedMessage:
      "This platform is on hold for now. We are sorry for the trouble.",
    publicOnlyTitle: "Post not available",
    publicOnlyMessage:
      "We could not access this {service} post. It may be private or limited to signed-in people. Check the link or try again in a moment.",
    statusAction: "See the state of each platform",
    audioUnsupportedTitle: "Audio unavailable",
    audioUnsupportedMessage:
      "This service cannot return audio only. Try the video mode.",
    networkTitle: "API unreachable",
    networkMessage:
      "Could not reach the server. Check your connection and try again.",
    timeoutTitle: "Too slow",
    timeoutMessage:
      "The server is taking too long to answer. Try again in a few seconds.",
    rateTitle: "Too many requests",
    rateMessage: "Too many requests in a short time. Try again in {limit} seconds.",
    authTitle: "Access denied",
    authMessage: "The server refused the request. Reload the page and try again.",
    authTurnstileTitle: "Anti-bot check",
    authTurnstileMessage:
      "The anti-bot challenge did not complete. It restarts on its own: try again in a moment. If it keeps failing, reload the page and allow challenges.cloudflare.com.",
    authSessionTitle: "Verification expired",
    authSessionMessage:
      "Your verification expired or was refused. Try again: a new challenge starts automatically.",
    authUnavailableTitle: "Verification unavailable",
    authUnavailableMessage:
      "The verification script could not load. Check your connection, allow challenges.cloudflare.com, then reload the page.",
    authNotConfiguredTitle: "Protection not configured",
    authNotConfiguredMessage:
      "Secure access is not ready on the server yet. Try again later.",
    contentTitle: "Content unavailable",
    contentMessage:
      "This media is private, restricted, too old, or blocked in your region. Try another link.",
    liveTitle: "Live stream",
    liveMessage:
      "This media is still live, so it cannot be fetched. Wait for the stream to end and try again.",
    privateVideoTitle: "Private video",
    privateVideoMessage:
      "This video is private. Change its visibility or choose another link.",
    ageVideoTitle: "Age-restricted video",
    ageVideoMessage:
      "This video is age-restricted and cannot be fetched without an account. Try another link.",
    regionVideoTitle: "Video blocked in a region",
    regionVideoMessage:
      "This video is blocked in the server's region. Try another link.",
    regionTitle: "Content blocked in a region",
    regionMessage:
      "This content is blocked in the server's region. Try another link.",
    paidTitle: "Paid content",
    paidMessage:
      "This content requires a purchase. Paid content cannot be fetched.",
    notFoundTitle: "Media not found",
    notFoundMessage:
      "This media does not exist or is no longer reachable. Check the link and try again.",
    postPrivateTitle: "Private account",
    postPrivateMessage:
      "This post comes from a private account. Try another link.",
    postAgeTitle: "Age-restricted post",
    postAgeMessage:
      "This post is age-restricted and cannot be fetched without an account. Try another link.",
    youtubeClosedTitle: "YouTube is paused",
    youtubeClosedMessage:
      "Downloads from YouTube are on hold for now because of restrictions on YouTube's side. We are sorry for the trouble.",
    youtubeDrmTitle: "Protected video",
    youtubeDrmMessage:
      "This YouTube video is protected by a digital lock. Try another video.",
    soundcloudDrmTitle: "Protected track",
    soundcloudDrmMessage:
      "This SoundCloud track is probably protected by a digital lock. Try another track.",
    emptyMediaTitle: "No media found",
    emptyMediaMessage:
      "No downloadable file was found at this address. Check the link and try again.",
    shortLinkTitle: "Short link unreadable",
    shortLinkMessage:
      "This short link could not be resolved. Open it in the browser to get the full address, then try again.",
    serviceBusyTitle: "Service busy",
    serviceBusyMessage:
      "The origin service is limiting requests right now. Try again in a few seconds.",
    capacityTitle: "Server busy",
    capacityMessage:
      "The server is already handling many requests. Try again in a moment.",
    outdatedTitle: "Update needed",
    outdatedMessage:
      "The server response is no longer compatible with this page. Reload the page and try again.",
    tooLongTitle: "Media too long",
    tooLongMessage:
      "This media is over the {limit} minute limit. Try a shorter one.",
    serviceTemporaryTitle: "Service temporarily unavailable",
    serviceTemporaryMessage:
      "The origin service did not answer correctly. Try again in a few minutes.",
    httpTitle: "Server error",
    httpMessage: "The server returned an error. Try again in a moment.",
    parseTitle: "Unexpected response",
    parseMessage: "The server returned a response we could not read. Try again.",
    genericTitle: "That did not work",
    genericMessage: "Something went wrong. Try again in a few seconds.",
  },
  footer: {
    note: "No ads, no trackers, no content stored.",
    engine: "Engine: cobalt API, unmodified, under the AGPL-3.0 licence.",
    termsBefore: "By continuing, you accept the ",
    termsLink: "terms of use",
    termsAfter: ".",
    pagesLabel: "Site",
    resourcesLabel: "Resources",
    pages: {
      journal: "Changelog",
      faq: "FAQ",
      community: "Community and contact",
      legal: "Legal notices",
      about: "About",
      privacy: "Privacy",
      terms: "Terms",
      credits: "Credits",
    },
    resources: {
      source: "Source code",
      status: "Service status",
      origin: "Original project",
      engineSource: "Engine code",
      technical: "Technical info",
    },
  },
  a11y: {
    status: "Request status",
    result: "Result",
    skipToContent: "Skip to content",
  },
  notFound: {
    kicker: "Error 404",
    title: "Page not found",
    message:
      "The link may be incomplete, or the page has moved. Check the address and try again.",
    backHome: "Back to home",
  },
  settings: {
    kicker: "On this device",
    title: "Settings",
    intro:
      "Choose how Mille Megas behaves on this device. Everything is saved in your browser.",
    saved: "Settings saved",
    savedHint: "They stay on this device.",
    sectionsLabel: "Settings sections",
    sections: {
      appearance: "Appearance",
      accessibility: "Accessibility",
      video: "Video",
      audio: "Audio",
      metadata: "Metadata",
      saving: "Saving",
      subtitles: "Subtitles",
      processing: "Local processing",
      advanced: "Advanced",
    },
    appearanceTitle: "Appearance",
    appearanceHint:
      "Choose the flat light theme, white and grey, or the dark theme. Automatic follows your device setting.",
    themeTitle: "Theme",
    themeHint:
      "Your choice stays on this device. Automatic follows the system theme, with no flash while loading.",
    themeAuto: "Automatic",
    themeLight: "Light",
    themeDark: "Dark",
    languageTitle: "Language",
    languageHint:
      "The site language follows the address. Your choice is remembered here.",
    languageNames: {
      fr: "Français",
      en: "English",
    },
    accessibilityTitle: "Accessibility",
    reduceMotionTitle: "Reduce motion",
    reduceMotionHint:
      "Softens movement and transitions. Your system setting is still respected.",
    reduceTransparencyTitle: "Reduce transparency",
    reduceTransparencyHint:
      "Makes surfaces opaque and removes background patterns.",
    hapticsTitle: "Haptic feedback",
    hapticsHint:
      "A short vibration confirms a finished fetch, when the device supports it. Turn it off here if it bothers you.",
    autoOpenQueueTitle: "Open the queue automatically",
    autoOpenQueueHint:
      "Opens the queue panel as soon as a request starts. When off, the queue stays available from the button at the top.",
    videoTitle: "Video",
    videoQualityTitle: "Preferred quality",
    videoQualityHint: "The quality picked when a video fetch starts.",
    qualityMax: "Max",
    videoGifTitle: "Convert GIFs on X",
    videoGifHint:
      "Turns animated GIFs from X (Twitter) into a GIF file. Turn off to keep the original video.",
    videoCodecTitle: "Preferred codec",
    videoCodecHint:
      "Used by YouTube once it reopens. H.264 is the most compatible; AV1 and VP9 offer better quality.",
    videoContainerTitle: "Preferred container",
    videoContainerHint:
      "Used by YouTube once it reopens. Auto follows the chosen codec.",
    videoAllowH265Title: "Allow H.265",
    videoAllowH265Hint:
      "Used by TikTok. Better quality, less compatible.",
    codecNames: {
      h264: "H.264",
      av1: "AV1",
      vp9: "VP9",
    },
    containerNames: {
      auto: "Auto",
      mp4: "MP4",
      webm: "WebM",
      mkv: "MKV",
    },
    videoAdvancedUnavailable:
      "Codec and container stay hidden while YouTube is closed: no open service uses them.",
    audioTitle: "Audio",
    audioFormatTitle: "Preferred format",
    formatBest: "Best",
    audioFormatHint: "The format picked when an audio fetch starts.",
    audioBitrateTitle: "Preferred bitrate",
    audioBitrateHint: "The bitrate used for compressed formats.",
    audioBitrateUnavailable:
      "This format keeps its original bitrate; the setting does not apply.",
    audioBetterAudioTitle: "Better audio (YouTube)",
    audioBetterAudioHint:
      "Used for YouTube audio fetches once it reopens. The service may not provide it.",
    metadataTitle: "Metadata",
    metadataEnabledTitle: "Keep file metadata",
    metadataEnabledHint:
      "Title, artist and audio cover added to the file when available. Turn off to remove them.",
    saveTitle: "Saving",
    saveMethodTitle: "Preferred method",
    saveMethodHint: "What the main button does when the file is ready.",
    saveMethods: {
      ask: { label: "Ask", hint: "Opens a choice for every file." },
      download: { label: "Download", hint: "Saves the file directly." },
      share: { label: "Share", hint: "Opens the system share menu." },
      copy: { label: "Copy link", hint: "Copies the file address." },
    },
    saveFallbackNote:
      "If the method is not available on this device, a choice opens instead.",
    alwaysProxyTitle: "Always tunnel",
    alwaysProxyHint:
      "Sends every file through the server: your IP address and local network restrictions stay hidden, and file names remain readable.",
    filenameTitle: "File name",
    filenameStyleTitle: "Name style",
    filenameStyleHint:
      "The server applies this style when the service supports it.",
    filenameStyles: {
      classic: {
        label: "Classic",
        hint: "Service and id, without the title.",
      },
      basic: { label: "Simple", hint: "Title and quality." },
      pretty: { label: "Readable", hint: "Title, quality and service." },
      nerdy: {
        label: "Technical",
        hint: "Title, quality, service and id.",
      },
    },
    filenamePreviewVideo: "Video preview",
    filenamePreviewAudio: "Audio preview",
    filenamePreviewTitle: "Sample media",
    filenamePreviewAuthor: "Author",
    subtitlesTitle: "Subtitles",
    subtitlesLangTitle: "Subtitle language",
    subtitlesHint:
      "Adds subtitles in this language when the service provides them. They only apply to videos.",
    subtitlesNone: "No subtitles",
    subtitlesUnavailableNote:
      "Some services only have one track: it is used when you pick a language.",
    advancedTitle: "Advanced",
    advancedHint:
      "These settings change how the site works. Use them with care.",
    processingTitle: "Local processing",
    processingHint:
      "The browser can assemble video and audio, change the container or extract audio itself, instead of asking the server to do it.",
    processingModeTitle: "When to use local processing",
    processingModes: {
      disabled: {
        label: "Off",
        hint: "The server assembles and prepares the file. This is the simplest behaviour.",
      },
      preferred: {
        label: "When needed",
        hint: "The browser handles media that needs assembling, and leaves the rest to the server.",
      },
      forced: {
        label: "Always",
        hint: "Every request that can be processed locally will be. Other files still go through the server.",
      },
    },
    processingEngineNote:
      "The ffmpeg engine (about 16 MB, LGPL, served by Mille Megas) is downloaded only on the first local processing, then released after a minute of inactivity. Your files stay in the tab: nothing is sent for assembling.",
    processingLimits:
      "The local engine muxes video and audio, repairs a file and extracts audio. GIF conversion stays on the server. Above about 1.5 GB, the browser memory may run out.",
    processingDeviceNote:
      "On Android with Chrome, memory can run out on large files: start with “When needed”.",
    processingRepairLink: "Open the Repair tool",
    instanceTitle: "Custom instance",
    instanceHint:
      "Requests go through Mille Megas by default. You can send them to another instance that speaks the cobalt API instead.",
    customInstanceTitle: "Use a custom instance",
    customInstanceHint:
      "Every request will go straight from your browser to this address, without passing through our server.",
    instanceUrlTitle: "Instance address",
    instanceUrlPlaceholder: "https://example.org",
    instanceUrlInvalid: "Invalid address: enter a full http(s) address.",
    instanceUrlEmpty: "Enter the instance address.",
    accessKeySwitchTitle: "Use an access key",
    accessKeySwitchHint:
      "Adds the key to every request. Only needed when the instance asks for one.",
    accessKeyValueTitle: "Key",
    accessKeyPlaceholder: "Paste the key given by the instance",
    accessKeyInfo:
      "The key stays on this device and is never sent to Mille Megas.",
    instanceWarning:
      "Warning: a custom instance is a third-party service. Its availability, security and handling of your links are outside Mille Megas' control. Only use an instance you know and trust. Some instances refuse requests from another site (CORS); in that case the address will not answer.",
    dataTitle: "Settings data",
    dataHint:
      "Export your settings to a file, import them elsewhere, or start over.",
    exportKeyNote:
      "The export includes the access key when it is enabled.",
    import: "Import",
    export: "Export",
    reset: "Reset",
    resetConfirm: "Reset every setting?",
    resetConfirmHint:
      "This device's preferences will return to their default values.",
    clearCache: "Clear cache",
    clearCacheConfirm: "Clear the cache and the settings?",
    clearCacheConfirmHint:
      "Removes the saved settings and the files the site cached on this device.",
    confirm: "Confirm",
    cancel: "Cancel",
    imported: "Settings imported",
    importedHint: "They are applied on this device.",
    importFailedEmpty: "The file is empty.",
    importFailedJson: "This file is not valid JSON.",
    importFailedShape: "This file does not contain Mille Megas settings.",
    importFailedVersion: "This file comes from a newer version of the site.",
    exported: "Settings exported",
    exportedHint: "The file has been downloaded.",
    resetDone: "Settings reset",
    cacheCleared: "Cache cleared",
    technicalLink: "View technical info",
    technicalHint: "Version, API address, browser and active settings.",
    storageNote:
      "No account, no server: these settings never leave this browser.",
  },
  technical: {
    title: "Technical info",
    intro:
      "What this page knows about your browser and the active settings. Nothing is sent: everything is computed on this device.",
    versionTitle: "Version",
    appVersion: "Site version",
    serverVersion: "Server version",
    unknown: "Unknown",
    apiTitle: "API",
    apiBase: "Address in use",
    apiMode: "Mode",
    apiModeProxy: "Through Mille Megas",
    apiModeCustom: "Custom instance",
    apiKey: "Access key",
    apiKeyOn: "In use",
    apiKeyOff: "No",
    browserTitle: "Browser",
    userAgent: "Identifier",
    language: "Language",
    languages: "Accepted languages",
    platform: "Platform",
    screen: "Screen",
    online: "Online",
    yes: "Yes",
    no: "No",
    capabilitiesTitle: "Capabilities",
    share: "System sharing",
    copy: "Clipboard copy",
    download: "Direct download",
    haptics: "Vibration",
    storage: "Local storage",
    standalone: "Installed app",
    settingsTitle: "Active settings",
    settingsHint:
      "Values saved on this device, exportable from the Advanced section.",
    copyAction: "Copy",
    copied: "Copied",
    copyFailed: "Copy failed",
    refresh: "Refresh",
  },
};

const dictionaries: Record<Locale, Messages> = { fr, en };

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale];
}
