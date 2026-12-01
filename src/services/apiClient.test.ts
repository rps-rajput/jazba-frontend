import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authorizationErrorMessage } from "../features/auth/authorizationMessage";
import { ApiClientError, apiRequest, setAccessTokenProvider } from "./apiClient";

describe("apiClient NETWORK_ERROR and HTTP discrimination", () => {
  beforeEach(() => {
    setAccessTokenProvider(() => "test-access-token");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setAccessTokenProvider(null);
  });

  it("maps fetch network failures to NETWORK_ERROR without treating them as HTTP errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );

    await expect(apiRequest("/api/v1/health")).rejects.toMatchObject({
      name: "ApiClientError",
      status: 0,
      code: "NETWORK_ERROR",
      message: "Unable to reach the API. Check that the backend is running and reachable.",
    });
  });

  it("maps AbortError cancellations to NETWORK_ERROR with cancel copy", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("Aborted", "AbortError");
      }),
    );

    await expect(apiRequest("/api/v1/health", { signal: AbortSignal.abort() })).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      status: 0,
      message: "Request was cancelled.",
    });
  });

  it("keeps HTTP error codes distinct from NETWORK_ERROR", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            error: {
              code: "PERMISSION_DENIED",
              message: "Missing grant",
              details: [],
            },
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    await expect(apiRequest("/api/v1/gyms/g1/metrics/members")).rejects.toMatchObject({
      status: 403,
      code: "PERMISSION_DENIED",
      message: "Missing grant",
    });
  });

  it("preserves Authorization bearer when auth is enabled", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: { ok: true }, meta: {} }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiRequest("/api/v1/auth/me");
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer test-access-token");
  });

  it("omits Authorization when auth is false", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: { ok: true }, meta: {} }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiRequest("/public/check-in", { auth: false });
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
  });

  it("keeps MODULE_SCHEMA_MISMATCH / INTEGRITY_CONFLICT distinguishable from network failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            error: {
              code: "MODULE_SCHEMA_MISMATCH",
              message: "apply pending Alembic migrations",
              details: [{ field: "modules" }],
            },
          }),
          { status: 422, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const err = await apiRequest("/api/v1/platform/gyms/g1/modules", {
      method: "PUT",
      body: { reason: "x", modules: [] },
    }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiClientError);
    expect(err.code).toBe("MODULE_SCHEMA_MISMATCH");
    expect(err.code).not.toBe("NETWORK_ERROR");
    expect(authorizationErrorMessage(err, "fallback")).toMatch(/Alembic/i);
  });
});
