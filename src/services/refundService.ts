import { apiRequest } from "./apiClient";
import type { MembershipRefund, PaymentMethod } from "../types/refunds";

export async function listRefunds(
  gymId: string,
  options: { membershipId?: string; status?: string } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.membershipId) params.set("membership_id", options.membershipId);
  if (options.status) params.set("status", options.status);
  const query = params.toString();
  return apiRequest<{ items: MembershipRefund[] }>(
    `/api/v1/gyms/${gymId}/membership-refunds/${query ? `?${query}` : ""}`,
    { method: "GET", signal },
  );
}

export async function recordRefund(
  gymId: string,
  payload: {
    membership_id: string;
    amount: string;
    method: PaymentMethod;
    reason: string;
    refund_date?: string;
    refunded_at?: string;
    idempotency_key: string;
  },
) {
  return apiRequest<MembershipRefund>(`/api/v1/gyms/${gymId}/membership-refunds/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function voidRefund(
  gymId: string,
  refundId: string,
  payload: { reason: string; idempotency_key: string },
) {
  return apiRequest<MembershipRefund>(
    `/api/v1/gyms/${gymId}/membership-refunds/${refundId}/void`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function getRevenueAllocation(
  gymId: string,
  membershipId: string,
  signal?: AbortSignal,
) {
  return apiRequest<{
    net_membership_earnings: string;
    gross_membership_earnings: string;
    buckets: Array<{
      label: string;
      capacity: string;
      net_allocated: string;
    }>;
  }>(`/api/v1/gyms/${gymId}/memberships/${membershipId}/revenue-allocation`, {
    method: "GET",
    signal,
  });
}
