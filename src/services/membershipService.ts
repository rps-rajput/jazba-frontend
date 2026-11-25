import { apiRequest } from "./apiClient";
import type { MembershipSummary } from "../types/members";

export type EnrollPayload = {
  member_id: string;
  plan_id: string;
  start_date: string;
  discount_amount?: string;
  confirm_overlap?: boolean;
};

export type RenewPayload = {
  plan_id: string;
  start_date: string;
  discount_amount?: string;
  confirm_overlap?: boolean;
};

export async function enrollMembership(
  gymId: string,
  payload: EnrollPayload,
  signal?: AbortSignal,
) {
  return apiRequest<MembershipSummary>(`/api/v1/gyms/${gymId}/memberships/`, {
    method: "POST",
    body: payload,
    signal,
  });
}

export async function renewMembership(
  gymId: string,
  membershipId: string,
  payload: RenewPayload,
  signal?: AbortSignal,
) {
  return apiRequest<MembershipSummary>(
    `/api/v1/gyms/${gymId}/memberships/${membershipId}/renew`,
    {
      method: "POST",
      body: payload,
      signal,
    },
  );
}
