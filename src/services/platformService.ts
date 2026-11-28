import { apiRequest } from "./apiClient";

export type PlatformModule = {
  key: string;
  label: string;
  enabled: boolean;
  usage_limit: number | null;
};

export type PlatformGymOwner = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
};

export type PlatformGym = {
  id: string;
  name: string;
  status: "active" | "suspended" | string;
  phone: string | null;
  email: string | null;
  city: string | null;
  state: string | null;
  timezone: string;
  currency_code: string;
  created_at: string | null;
  live_active_members: number;
  as_of_date: string;
  owner: PlatformGymOwner | null;
  modules: PlatformModule[];
  support_access?: { read_only: boolean; required: boolean };
};

export type PlatformGymListData = {
  items: PlatformGym[];
};

export type PlatformGymListMeta = {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
};

export type PlatformGymWiseMetric = {
  gym_id: string;
  name: string;
  status: string;
  live_active_members: number;
  as_of_date: string;
};

export type PlatformSignupBucket = {
  date: string;
  count: number;
};

export type PlatformMetrics = {
  total_gyms: number;
  active_gyms: number;
  suspended_gyms: number;
  aggregate_live_active_members: number;
  gym_wise: PlatformGymWiseMetric[];
  signups_by_day: PlatformSignupBucket[];
  subscription_metrics: {
    status: "unavailable";
    reason: "subscription_billing_not_implemented" | string;
  };
};

export type SupportAccessGrant = {
  id: string;
  gym_id: string;
  actor_user_id: string;
  reason: string;
  status: "active" | "ended" | string;
  started_at: string | null;
  ends_at: string | null;
  ended_at: string | null;
  read_only: boolean;
};

function withQuery(path: string, params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export async function fetchPlatformGyms(
  options: { q?: string; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PlatformGymListData>(
    withQuery("/api/v1/platform/gyms", {
      q: options.q,
      page: options.page,
      page_size: options.pageSize,
    }),
    { method: "GET", signal },
  );
}

export async function fetchPlatformMetrics(signal?: AbortSignal) {
  return apiRequest<PlatformMetrics>("/api/v1/platform/metrics", { method: "GET", signal });
}

export async function fetchPlatformGymDetail(gymId: string, signal?: AbortSignal) {
  return apiRequest<PlatformGym>(`/api/v1/platform/gyms/${gymId}`, { method: "GET", signal });
}

export async function activatePlatformGym(gymId: string, reason: string) {
  return apiRequest<PlatformGym>(`/api/v1/platform/gyms/${gymId}/activate`, {
    method: "POST",
    body: { reason },
  });
}

export async function suspendPlatformGym(gymId: string, reason: string) {
  return apiRequest<PlatformGym>(`/api/v1/platform/gyms/${gymId}/suspend`, {
    method: "POST",
    body: { reason },
  });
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

export async function startSupportAccess(body: {
  gymId: string;
  reason: string;
  endsAt?: string;
}) {
  return apiRequest<SupportAccessGrant>("/api/v1/platform/support-access", {
    method: "POST",
    body: {
      gym_id: body.gymId,
      reason: body.reason,
      ends_at: body.endsAt,
    },
  });
}

export async function listSupportAccess(
  options: { activeOnly?: boolean } = {},
  signal?: AbortSignal,
) {
  return apiRequest<{ items: SupportAccessGrant[] }>(
    withQuery("/api/v1/platform/support-access", {
      active_only: options.activeOnly,
    }),
    { method: "GET", signal },
  );
}

export async function endSupportAccess(grantId: string) {
  return apiRequest<SupportAccessGrant>(`/api/v1/platform/support-access/${grantId}/end`, {
    method: "POST",
  });
}
