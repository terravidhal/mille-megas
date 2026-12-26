import { ApiTransportError, type ApiErrorDetails } from "./api";
import { AuthError } from "./auth";
import { fillTemplate } from "./format";
import type { Messages } from "./messages";
import { displayService, isPublicOnlyService } from "./services";

export type ErrorTone = "error" | "notice";

export interface UiError {
  title: string;
  message: string;
  tone: ErrorTone;
  action?: { href: string; label: string };
  // The page adds a localized link to the status page.
  statusLink?: boolean;
  // Trying the same link again cannot work, so the button must not offer it.
  paused?: boolean;
}

const API_PREFIX = "error.api.";

function stripPrefix(code: string | undefined): string {
  if (!code) return "";
  return code.startsWith(API_PREFIX) ? code.slice(API_PREFIX.length) : code;
}

export function serviceClosedError(
  messages: Messages,
  service?: string,
): UiError {
  if (service === "youtube") {
    return {
      title: messages.errors.youtubeClosedTitle,
      message: messages.errors.youtubeClosedMessage,
      tone: "notice",
      statusLink: true,
      paused: true,
    };
  }
  const known = displayService(service);
  return {
    title: known
      ? fillTemplate(messages.errors.serviceClosedTitle, { service: known })
      : messages.errors.serviceClosedUnknownTitle,
    message: messages.errors.serviceClosedMessage,
    tone: "notice",
    statusLink: true,
    paused: true,
  };
}

export function validationError(
  messages: Messages,
  kind: "empty" | "invalid" | "unsupported",
): UiError {
  if (kind === "empty") {
    return {
      title: messages.errors.emptyTitle,
      message: messages.errors.emptyMessage,
      tone: "error",
    };
  }
  if (kind === "invalid") {
    return {
      title: messages.errors.invalidTitle,
      message: messages.errors.invalidMessage,
      tone: "error",
    };
  }
  return {
    title: messages.errors.unsupportedTitle,
    message: messages.errors.unsupportedMessage,
    tone: "error",
  };
}

export function resolveApiError(
  messages: Messages,
  details: ApiErrorDetails | undefined,
  service?: string,
): UiError {
  const code = stripPrefix(details?.code);
  const limit = details?.context?.limit;
  const errors = messages.errors;

  function make(
    title: string,
    message: string,
    tone: ErrorTone = "error",
  ): UiError {
    return { title, message, tone };
  }

  if (code === "service.disabled") {
    return serviceClosedError(messages, details?.context?.service);
  }

  if (
    code === "service.unsupported" ||
    code === "link.invalid" ||
    code === "link.unsupported" ||
    code === "link.missing"
  ) {
    return validationError(messages, "unsupported");
  }

  if (code === "service.audio_not_supported") {
    return make(
      errors.audioUnsupportedTitle,
      errors.audioUnsupportedMessage,
      "notice",
    );
  }

  if (code === "auth.not_configured") {
    return make(errors.authNotConfiguredTitle, errors.authNotConfiguredMessage);
  }

  if (code === "auth.turnstile.missing" || code === "auth.turnstile.invalid") {
    return make(errors.authTurnstileTitle, errors.authTurnstileMessage, "notice");
  }

  if (code === "auth.jwt.missing" || code === "auth.jwt.invalid") {
    return make(errors.authSessionTitle, errors.authSessionMessage, "notice");
  }

  if (code.startsWith("auth.")) {
    return make(errors.authTitle, errors.authMessage);
  }

  if (code === "rate_exceeded") {
    return make(
      errors.rateTitle,
      fillTemplate(errors.rateMessage, { limit: limit ?? 30 }),
    );
  }

  if (code === "capacity") {
    return make(errors.capacityTitle, errors.capacityMessage);
  }

  if (code === "unreachable") {
    return make(errors.networkTitle, errors.networkMessage);
  }

  if (code === "timed_out") {
    return make(errors.timeoutTitle, errors.timeoutMessage);
  }

  if (code === "content.too_long") {
    return make(
      errors.tooLongTitle,
      fillTemplate(errors.tooLongMessage, { limit: limit ?? 60 }),
    );
  }

  if (code === "content.video.live") {
    return make(errors.liveTitle, errors.liveMessage);
  }

  if (code === "content.video.private") {
    return make(errors.privateVideoTitle, errors.privateVideoMessage);
  }

  if (code === "content.video.age") {
    return make(errors.ageVideoTitle, errors.ageVideoMessage);
  }

  if (code === "content.video.region" || code === "content.region") {
    return make(errors.regionTitle, errors.regionMessage);
  }

  if (code === "content.paid") {
    return make(errors.paidTitle, errors.paidMessage);
  }

  // Without an account, an empty or missing answer from these platforms
  // usually means "signed-in people only", not a wrong link.
  if (
    isPublicOnlyService(service) &&
    (code === "fetch.empty" ||
      code === "content.post.unavailable" ||
      code === "content.video.unavailable")
  ) {
    const name = { service: displayService(service) };
    return {
      title: fillTemplate(errors.publicOnlyTitle, name),
      message: fillTemplate(errors.publicOnlyMessage, name),
      tone: "notice",
      statusLink: true,
    };
  }

  if (
    code === "content.video.unavailable" ||
    code === "content.post.unavailable"
  ) {
    return make(errors.notFoundTitle, errors.notFoundMessage);
  }

  if (code === "content.post.private") {
    return make(errors.postPrivateTitle, errors.postPrivateMessage);
  }

  if (code === "content.post.age") {
    return make(errors.postAgeTitle, errors.postAgeMessage);
  }

  if (code.startsWith("content.")) {
    return make(errors.contentTitle, errors.contentMessage);
  }

  if (code === "soundcloud.maybe_drm") {
    return make(errors.soundcloudDrmTitle, errors.soundcloudDrmMessage);
  }

  if (code === "youtube.disabled_main_instance") {
    return serviceClosedError(messages, "youtube");
  }

  if (code === "youtube.drm") {
    return make(errors.youtubeDrmTitle, errors.youtubeDrmMessage);
  }

  if (code.startsWith("youtube.")) {
    return make(errors.serviceTemporaryTitle, errors.serviceTemporaryMessage);
  }

  if (code === "fetch.empty") {
    return make(errors.emptyMediaTitle, errors.emptyMediaMessage);
  }

  if (code === "fetch.short_link") {
    return make(errors.shortLinkTitle, errors.shortLinkMessage);
  }

  if (code === "fetch.rate") {
    return make(errors.serviceBusyTitle, errors.serviceBusyMessage);
  }

  if (code.startsWith("fetch.")) {
    return make(errors.serviceTemporaryTitle, errors.serviceTemporaryMessage);
  }

  if (code === "invalid_body" || code === "unknown_response") {
    return make(errors.outdatedTitle, errors.outdatedMessage);
  }

  return make(errors.genericTitle, errors.genericMessage);
}

export function resolveAuthError(
  messages: Messages,
  error: AuthError,
): UiError {
  switch (error.kind) {
    case "not_configured":
      return {
        title: messages.errors.authNotConfiguredTitle,
        message: messages.errors.authNotConfiguredMessage,
        tone: "error",
      };
    case "turnstile_missing":
    case "turnstile_invalid":
      return {
        title: messages.errors.authTurnstileTitle,
        message: messages.errors.authTurnstileMessage,
        tone: "notice",
      };
    case "turnstile_unavailable":
      return {
        title: messages.errors.authUnavailableTitle,
        message: messages.errors.authUnavailableMessage,
        tone: "error",
      };
    case "jwt_missing":
    case "jwt_invalid":
      return {
        title: messages.errors.authSessionTitle,
        message: messages.errors.authSessionMessage,
        tone: "notice",
      };
    case "key_missing":
    case "key_invalid":
    case "key_not_found":
    case "key_ip_not_allowed":
    case "key_ua_not_allowed":
      return {
        title: messages.errors.authTitle,
        message: messages.errors.authMessage,
        tone: "error",
      };
    case "rate_exceeded":
      return {
        title: messages.errors.rateTitle,
        message: fillTemplate(messages.errors.rateMessage, {
          limit: error.limit ?? 30,
        }),
        tone: "error",
      };
    case "network":
      return {
        title: messages.errors.networkTitle,
        message: messages.errors.networkMessage,
        tone: "error",
      };
    case "timeout":
      return {
        title: messages.errors.timeoutTitle,
        message: messages.errors.timeoutMessage,
        tone: "error",
      };
    case "http":
      return {
        title: messages.errors.httpTitle,
        message: messages.errors.httpMessage,
        tone: "error",
      };
    default:
      return {
        title: messages.errors.parseTitle,
        message: messages.errors.parseMessage,
        tone: "error",
      };
  }
}

export function resolveTransportError(
  messages: Messages,
  error: unknown,
): UiError {
  if (error instanceof ApiTransportError) {
    if (error.kind === "network") {
      return {
        title: messages.errors.networkTitle,
        message: messages.errors.networkMessage,
        tone: "error",
      };
    }
    if (error.kind === "timeout") {
      return {
        title: messages.errors.timeoutTitle,
        message: messages.errors.timeoutMessage,
        tone: "error",
      };
    }
    if (error.kind === "http") {
      if (error.status === 429) {
        return {
          title: messages.errors.rateTitle,
          message: fillTemplate(messages.errors.rateMessage, { limit: 30 }),
          tone: "error",
        };
      }
      if (error.status === 401 || error.status === 403) {
        return {
          title: messages.errors.authTitle,
          message: messages.errors.authMessage,
          tone: "error",
        };
      }
      return {
        title: messages.errors.httpTitle,
        message: messages.errors.httpMessage,
        tone: "error",
      };
    }
    return {
      title: messages.errors.parseTitle,
      message: messages.errors.parseMessage,
      tone: "error",
    };
  }

  if (
    error instanceof DOMException &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  ) {
    return {
      title: messages.errors.timeoutTitle,
      message: messages.errors.timeoutMessage,
      tone: "error",
    };
  }

  return {
    title: messages.errors.genericTitle,
    message: messages.errors.genericMessage,
    tone: "error",
  };
}
