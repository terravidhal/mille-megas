import type { RequestBody } from "./request";

export const DEFAULT_API_URL = "https://millemorales-api.terravidhal.me";
export const MEDIA_PROXY_PATH = "/api/media";

export interface ApiErrorDetails {
  code?: string;
  context?: {
    service?: string;
    limit?: number;
  };
}

export interface PickerItem {
  type?: string;
  url: string;
  thumbUrl?: string;
  thumb?: string;
}

export type ApiResponse =
  | {
      status: "tunnel" | "redirect";
      url: string;
      filename: string;
      /** Bytes, added by our own proxy when the source announces it. */
      size?: number;
      sizeEstimated?: boolean;
    }
  | {
      status: "local-processing";
      type?: string;
      service?: string;
      tunnel?: string[];
      output?: {
        type?: string;
        filename?: string;
        subtitles?: boolean;
        metadata?: {
          title?: string;
          artist?: string;
          album?: string;
        };
      };
      audio?: {
        copy?: boolean;
        format?: string;
        bitrate?: string;
        cover?: boolean;
        cropCover?: boolean;
      };
      isHLS?: boolean;
    }
  | {
      status: "picker";
      picker?: PickerItem[];
      audio?: string;
      audioFilename?: string;
    }
  | {
      status: "error";
      error?: ApiErrorDetails;
    };

export type TransportKind = "network" | "timeout" | "http" | "parse";

export class ApiTransportError extends Error {
  readonly kind: TransportKind;
  readonly status?: number;

  constructor(kind: TransportKind, status?: number) {
    super(`API transport failure: ${kind}`);
    this.name = "ApiTransportError";
    this.kind = kind;
    this.status = status;
  }
}

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  return (configured || DEFAULT_API_URL).replace(/\/+$/, "");
}

function isApiResponse(value: unknown): value is ApiResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { status?: unknown }).status === "string"
  );
}

export interface DirectRequestConfig {
  baseUrl: string;
  apiKey?: string | null;
}

export interface RequestMediaInit {
  signal?: AbortSignal;
  token?: string | null;
  direct?: DirectRequestConfig | null;
}

export async function requestMedia(
  body: RequestBody,
  init?: RequestMediaInit,
): Promise<ApiResponse> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  const direct = init?.direct ?? null;
  const endpoint = direct
    ? `${direct.baseUrl.replace(/\/+$/, "")}/`
    : MEDIA_PROXY_PATH;

  if (direct) {
    const key = direct.apiKey?.trim();
    if (key) headers.Authorization = `Api-Key ${key}`;
  } else if (init?.token) {
    headers.Authorization = `Bearer ${init.token}`;
  }

  let response: Response;

  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: init?.signal,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
  } catch (error) {
    if (
      error instanceof DOMException &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      throw new ApiTransportError("timeout");
    }
    throw new ApiTransportError("network");
  }

  let payload: unknown;
  try {
    const text = await response.text();
    payload = text ? JSON.parse(text) : undefined;
  } catch {
    payload = undefined;
  }

  // The API reports domain errors with a JSON body, including on 400/401/429.
  if (isApiResponse(payload)) return payload;

  if (!response.ok) {
    throw new ApiTransportError("http", response.status);
  }

  throw new ApiTransportError("parse");
}
