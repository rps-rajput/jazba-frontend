import type { HealthData } from "../types/api";
import { apiRequest } from "./apiClient";

export async function fetchHealth() {
  return apiRequest<HealthData>("/api/v1/health");
}
