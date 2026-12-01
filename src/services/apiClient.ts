import { env } from "../lib/env";
import type { ApiErrorBody, ApiSuccess } from "../types/api";

export class ApiClientError extends Error {
  status: number;
  code: string;
  details: unknown[];

  constructor(status: number, code: string, message: string, details: unknown[] = []) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type AccessTokenProvider = () => string | null;

let accessTokenProvider: AccessTokenProvider | null = null;

/** Register a session access-token provider (used by AuthProvider). */
export function setAccessTokenProvider(provider: AccessTokenProvider | null): void {
  accessTokenProvider = provider;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
  /** When false, never attach Authorization (public endpoints). Default true. */
  auth?: boolean;
  signal?: AbortSignal;
};

/** Summarise FastAPI/Pydantic validation details as "field: reason; …" (max 3). */
function validationFieldMessages(details: unknown[]): string {
  const parts: string[] = [];
  for (const item of details) {
    if (!item || typeof item !== "object") continue;
    const { loc, msg } = item as { loc?: unknown; msg?: unknown };
    if (typeof msg !== "string") continue;
    const field = Array.isArray(loc)
      ? loc.filter((part) => part !== "body" && part !== "query").join(".")
      : "";
    parts.push(field ? `${field}: ${msg}` : msg);
    if (parts.length === 3) break;
  }
  return parts.join("; ");
}

function networkErrorMessage(err: unknown): string {
  if (err instanceof DOMException && err.name === "AbortError") {
    return "Request was cancelled.";
  }
  const raw = err instanceof Error ? err.message : "";
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(raw)) {
    return "Unable to reach the API. Check that the backend is running and reachable.";
  }
  return raw || "Unable to reach the API.";
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiSuccess<T>> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const useAuth = options.auth !== false;
  const token = useAuth ? (options.token ?? accessTokenProvider?.() ?? null) : null;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${env.apiBaseUrl}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (err) {
    throw new ApiClientError(0, "NETWORK_ERROR", networkErrorMessage(err));
  }

  const payload = (await response.json().catch(() => null)) as ApiSuccess<T> | ApiErrorBody | null;

  if (!response.ok) {
    const errorBody = payload as ApiErrorBody | null;
    const details = errorBody?.error?.details ?? [];
    let message = errorBody?.error?.message ?? `Request failed with status ${response.status}`;
    if (errorBody?.error?.code === "VALIDATION_ERROR") {
      const fieldMessages = validationFieldMessages(details);
      if (fieldMessages) message = `${message} ${fieldMessages}`;
    }
    throw new ApiClientError(
      response.status,
      errorBody?.error?.code ?? "HTTP_ERROR",
      message,
      details,
    );
  }

  if (!payload || !("data" in payload)) {
    throw new ApiClientError(500, "INVALID_ENVELOPE", "API response did not match the expected envelope.");
  }

  return payload;
}
