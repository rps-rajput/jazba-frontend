import { ApiClientError } from "../../services/apiClient";

/** User-facing copy for catalogue authorization failures (no internal key dumps). */
export function authorizationErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    if (err.code === "MODULE_DISABLED") {
      return "This feature is currently disabled for your gym.";
    }
    if (err.code === "PERMISSION_DENIED") {
      return "You do not have permission to perform this action.";
    }
    if (err.code === "OWNER_REQUIRED") {
      return "Only the gym owner can perform this action.";
    }
    if (err.code === "NETWORK_ERROR") {
      return err.message || "Unable to reach the API. Check that the backend is running and reachable.";
    }
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) {
    if (/failed to fetch|networkerror|load failed|network request failed/i.test(err.message)) {
      return "Unable to reach the API. Check that the backend is running and reachable.";
    }
    return err.message;
  }
  return fallback;
}
