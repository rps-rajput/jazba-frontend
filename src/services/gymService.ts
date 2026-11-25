import { apiRequest } from "./apiClient";
import type { GymCreatePayload, GymSummary } from "../types/gyms";

export async function createGym(payload: GymCreatePayload, signal?: AbortSignal) {
  return apiRequest<GymSummary>("/api/v1/gyms/", {
    method: "POST",
    body: payload,
    signal,
  });
}

export async function fetchCurrentGym(signal?: AbortSignal) {
  return apiRequest<GymSummary>("/api/v1/gyms/current", {
    method: "GET",
    signal,
  });
}
