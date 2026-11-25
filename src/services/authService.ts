import { apiRequest } from "./apiClient";
import type { AuthProfile } from "../types/auth";

export async function bootstrapProfile(token: string, signal?: AbortSignal) {
  return apiRequest<AuthProfile>("/api/v1/auth/bootstrap", {
    method: "POST",
    token,
    signal,
  });
}

export async function fetchMe(token: string, signal?: AbortSignal) {
  return apiRequest<AuthProfile>("/api/v1/auth/me", {
    method: "GET",
    token,
    signal,
  });
}
