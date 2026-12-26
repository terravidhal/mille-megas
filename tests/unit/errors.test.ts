import { describe, expect, it } from "vitest";

import { ApiTransportError } from "@/lib/api";
import { AuthError } from "@/lib/auth";
import {
  resolveApiError,
  resolveAuthError,
  resolveTransportError,
  serviceClosedError,
  validationError,
} from "@/lib/errors";
import { getMessages } from "@/lib/messages";

const fr = getMessages("fr");

describe("validationError", () => {
  it("has a clear message for each kind", () => {
    expect(validationError(fr, "empty").title).toBe("Aucun lien");
    expect(validationError(fr, "invalid").title).toBe("Lien invalide");
    expect(validationError(fr, "unsupported").title).toBe("Lien non reconnu");
  });
});

describe("serviceClosedError", () => {
  it("names the service when it is known", () => {
    const error = serviceClosedError(fr, "youtube");
    expect(error.title).toBe("YouTube est en pause");
    expect(error.tone).toBe("notice");
  });

  it("stays generic when the service is missing", () => {
    const error = serviceClosedError(fr, undefined);
    expect(error.title).toBe("Cette plateforme est en pause");
  });
});

describe("resolveApiError", () => {
  it("maps a disabled service to the closed state", () => {
    const error = resolveApiError(fr, {
      code: "error.api.service.disabled",
      context: { service: "dailymotion" },
    });
    expect(error.title).toBe("Dailymotion est en pause");
    expect(error.tone).toBe("notice");
  });

  it("maps YouTube failures to a temporary service error", () => {
    const error = resolveApiError(fr, { code: "error.api.youtube.login" });
    expect(error.title).toBe("Service momentanément indisponible");
  });

  it("maps the closed YouTube instance to its own message", () => {
    const error = resolveApiError(fr, {
      code: "error.api.youtube.disabled_main_instance",
    });
    expect(error.title).toBe("YouTube est en pause");
    expect(error.message).toContain("suspendu");
  });

  it("explains the missing account on platforms that hide posts", () => {
    for (const code of ["fetch.empty", "content.post.unavailable"]) {
      const error = resolveApiError(
        fr,
        { code: `error.api.${code}` },
        "instagram",
      );
      expect(error.title).toBe("Publication non accessible");
      expect(error.message).toContain("Instagram");
      expect(error.statusLink).toBe(true);
    }
  });

  it("keeps the plain message on platforms that need no account", () => {
    const error = resolveApiError(
      fr,
      { code: "error.api.fetch.empty" },
      "vimeo",
    );
    expect(error.title).toBe("Aucun média trouvé");
    expect(error.statusLink).toBeUndefined();
  });

  it("maps DRM failures to dedicated messages", () => {
    expect(
      resolveApiError(fr, { code: "error.api.youtube.drm" }).title,
    ).toBe("Vidéo protégée");
    expect(
      resolveApiError(fr, { code: "error.api.soundcloud.maybe_drm" }).title,
    ).toBe("Titre protégé");
  });

  it("maps content failures one by one", () => {
    expect(
      resolveApiError(fr, { code: "error.api.content.video.live" }).title,
    ).toBe("Diffusion en direct");
    expect(
      resolveApiError(fr, { code: "error.api.content.video.private" }).title,
    ).toBe("Vidéo privée");
    expect(
      resolveApiError(fr, { code: "error.api.content.video.age" }).title,
    ).toBe("Vidéo réservée aux adultes");
    expect(
      resolveApiError(fr, { code: "error.api.content.video.region" }).title,
    ).toBe("Contenu bloqué dans une région");
    expect(
      resolveApiError(fr, { code: "error.api.content.region" }).title,
    ).toBe("Contenu bloqué dans une région");
    expect(
      resolveApiError(fr, { code: "error.api.content.paid" }).title,
    ).toBe("Contenu payant");
    expect(
      resolveApiError(fr, { code: "error.api.content.video.unavailable" })
        .title,
    ).toBe("Média introuvable");
    expect(
      resolveApiError(fr, { code: "error.api.content.post.private" }).title,
    ).toBe("Compte privé");
    expect(
      resolveApiError(fr, { code: "error.api.content.post.age" }).title,
    ).toBe("Publication réservée aux adultes");
  });

  it("keeps an unknown content code generic", () => {
    expect(
      resolveApiError(fr, { code: "error.api.content.something_new" }).title,
    ).toBe("Contenu indisponible");
  });

  it("maps fetch failures to actionable messages", () => {
    expect(
      resolveApiError(fr, { code: "error.api.fetch.empty" }).title,
    ).toBe("Aucun média trouvé");
    expect(
      resolveApiError(fr, { code: "error.api.fetch.short_link" }).title,
    ).toBe("Lien raccourci illisible");
    expect(
      resolveApiError(fr, { code: "error.api.fetch.rate" }).title,
    ).toBe("Service saturé");
    expect(
      resolveApiError(fr, { code: "error.api.fetch.fail" }).title,
    ).toBe("Service momentanément indisponible");
  });

  it("maps capacity and outdated responses", () => {
    expect(
      resolveApiError(fr, { code: "error.api.capacity" }).title,
    ).toBe("Serveur occupé");
    expect(
      resolveApiError(fr, { code: "error.api.invalid_body" }).title,
    ).toBe("Mise à jour nécessaire");
    expect(
      resolveApiError(fr, { code: "error.api.unknown_response" }).title,
    ).toBe("Mise à jour nécessaire");
  });

  it("maps rate limiting and includes the delay", () => {
    const error = resolveApiError(fr, {
      code: "error.api.rate_exceeded",
      context: { limit: 12 },
    });
    expect(error.message).toContain("12");
  });

  it("maps unsupported links", () => {
    const error = resolveApiError(fr, { code: "error.api.link.unsupported" });
    expect(error.title).toBe("Lien non reconnu");
  });

  it("maps audio-not-supported to a notice", () => {
    const error = resolveApiError(fr, {
      code: "error.api.service.audio_not_supported",
    });
    expect(error.tone).toBe("notice");
  });

  it("maps a Turnstile failure to a clear anti-bot message", () => {
    const error = resolveApiError(fr, {
      code: "error.api.auth.turnstile.invalid",
    });
    expect(error.title).toBe("Vérification anti-robot");
    expect(error.tone).toBe("notice");
  });

  it("maps an expired JWT to a clear session message", () => {
    const error = resolveApiError(fr, {
      code: "error.api.auth.jwt.invalid",
    });
    expect(error.title).toBe("Vérification expirée");
    expect(error.tone).toBe("notice");
  });

  it("maps a server without Turnstile configured", () => {
    const error = resolveApiError(fr, {
      code: "error.api.auth.not_configured",
    });
    expect(error.title).toBe("Protection non configurée");
  });

  it("keeps API key failures as a denied access", () => {
    const error = resolveApiError(fr, {
      code: "error.api.auth.key.not_found",
    });
    expect(error.title).toBe("Accès refusé");
  });

  it("falls back to a generic error", () => {
    const error = resolveApiError(fr, { code: "error.api.something_new" });
    expect(error.title).toBe("Ça n'a pas marché");
  });
});

describe("resolveAuthError", () => {
  it("maps a missing Turnstile script to an actionable message", () => {
    const error = resolveAuthError(fr, new AuthError("turnstile_unavailable"));
    expect(error.title).toBe("Vérification indisponible");
    expect(error.message).toContain("challenges.cloudflare.com");
  });

  it("maps a refused challenge to a notice", () => {
    const error = resolveAuthError(fr, new AuthError("turnstile_invalid"));
    expect(error.title).toBe("Vérification anti-robot");
    expect(error.tone).toBe("notice");
  });

  it("maps an expired session", () => {
    const error = resolveAuthError(fr, new AuthError("jwt_invalid"));
    expect(error.title).toBe("Vérification expirée");
    expect(error.tone).toBe("notice");
  });

  it("maps a session rate limit and keeps the delay", () => {
    const error = resolveAuthError(
      fr,
      new AuthError("rate_exceeded", { limit: 7 }),
    );
    expect(error.message).toContain("7");
  });

  it("maps transport-like auth failures", () => {
    expect(resolveAuthError(fr, new AuthError("network")).title).toBe(
      "API injoignable",
    );
    expect(resolveAuthError(fr, new AuthError("timeout")).title).toBe(
      "Trop lent",
    );
    expect(resolveAuthError(fr, new AuthError("parse")).title).toBe(
      "Réponse inattendue",
    );
  });
});

describe("resolveTransportError", () => {
  it("maps network failures", () => {
    expect(
      resolveTransportError(fr, new ApiTransportError("network")).title,
    ).toBe("API injoignable");
  });

  it("maps timeouts", () => {
    expect(
      resolveTransportError(fr, new ApiTransportError("timeout")).title,
    ).toBe("Trop lent");
  });

  it("maps HTTP statuses", () => {
    expect(
      resolveTransportError(fr, new ApiTransportError("http", 429)).title,
    ).toBe("Trop de demandes");
    expect(
      resolveTransportError(fr, new ApiTransportError("http", 401)).title,
    ).toBe("Accès refusé");
    expect(
      resolveTransportError(fr, new ApiTransportError("http", 500)).title,
    ).toBe("Erreur du serveur");
  });

  it("maps unknown exceptions to the generic error", () => {
    expect(resolveTransportError(fr, new Error("boom")).title).toBe(
      "Ça n'a pas marché",
    );
  });
});
