import { describe, expect, it } from "vitest";

import { ApiClientError } from "../../services/apiClient";
import { authorizationErrorMessage } from "./authorizationMessage";

describe("authorizationErrorMessage", () => {
  it("maps MODULE_DISABLED and PERMISSION_DENIED", () => {
    expect(
      authorizationErrorMessage(
        new ApiClientError(403, "MODULE_DISABLED", "raw"),
        "fallback",
      ),
    ).toMatch(/disabled for your gym/i);
    expect(
      authorizationErrorMessage(
        new ApiClientError(403, "PERMISSION_DENIED", "raw"),
        "fallback",
      ),
    ).toMatch(/do not have permission/i);
    expect(
      authorizationErrorMessage(
        new ApiClientError(403, "OWNER_REQUIRED", "raw"),
        "fallback",
      ),
    ).toMatch(/gym owner/i);
  });

  it("maps network failures away from raw Failed to fetch", () => {
    expect(
      authorizationErrorMessage(
        new ApiClientError(0, "NETWORK_ERROR", "Unable to reach the API. Check that the backend is running and reachable."),
        "fallback",
      ),
    ).toMatch(/Unable to reach the API/i);
    expect(authorizationErrorMessage(new Error("Failed to fetch"), "fallback")).toMatch(
      /Unable to reach the API/i,
    );
  });

  it("falls back for unknown errors", () => {
    expect(authorizationErrorMessage(new Error("boom"), "fallback")).toBe("boom");
    expect(authorizationErrorMessage({}, "fallback")).toBe("fallback");
  });
});
