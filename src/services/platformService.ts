import { apiRequest } from "./apiClient";

export type PlatformModule = {
  key: string;
  label: string;
  enabled: boolean;
  usage_limit: number | null;
};

export type PlatformGym = {
  id: string;
  name: string;
  status: string;
  modules: PlatformModule[];
};

export async function fetchPlatformGyms() {
  return apiRequest<PlatformGym[]>("/api/v1/platform/gyms");
}

export async function updateGymModules(
  gymId: string,
  body: {
    reason: string;
    modules: Array<{ key: string; enabled: boolean; usage_limit?: number | null }>;
  },
) {
  return apiRequest<{ gym_id: string; modules: PlatformModule[] }>(
    `/api/v1/platform/gyms/${gymId}/modules`,
    { method: "PUT", body },
  );
}
