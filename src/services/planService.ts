import { apiRequest } from "./apiClient";
import type {
  MembershipPlan,
  MembershipPlanCreatePayload,
  MembershipPlanListData,
  MembershipPlanUpdatePayload,
} from "../types/plans";

export async function listPlans(
  gymId: string,
  options: { includeInactive?: boolean; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.includeInactive) {
    params.set("include_inactive", "true");
  }
  if (options.page) {
    params.set("page", String(options.page));
  }
  if (options.pageSize) {
    params.set("page_size", String(options.pageSize));
  }
  const query = params.toString();
  const path = `/api/v1/gyms/${gymId}/membership-plans/${query ? `?${query}` : ""}`;
  return apiRequest<MembershipPlanListData>(path, { method: "GET", signal });
}

export async function createPlan(
  gymId: string,
  payload: MembershipPlanCreatePayload,
  signal?: AbortSignal,
) {
  return apiRequest<MembershipPlan>(`/api/v1/gyms/${gymId}/membership-plans/`, {
    method: "POST",
    body: payload,
    signal,
  });
}

export async function fetchPlan(gymId: string, planId: string, signal?: AbortSignal) {
  return apiRequest<MembershipPlan>(`/api/v1/gyms/${gymId}/membership-plans/${planId}`, {
    method: "GET",
    signal,
  });
}

export async function updatePlan(
  gymId: string,
  planId: string,
  payload: MembershipPlanUpdatePayload,
  signal?: AbortSignal,
) {
  return apiRequest<MembershipPlan>(`/api/v1/gyms/${gymId}/membership-plans/${planId}`, {
    method: "PATCH",
    body: payload,
    signal,
  });
}

export async function deactivatePlan(gymId: string, planId: string, signal?: AbortSignal) {
  return apiRequest<MembershipPlan>(
    `/api/v1/gyms/${gymId}/membership-plans/${planId}/deactivate`,
    { method: "POST", signal },
  );
}
