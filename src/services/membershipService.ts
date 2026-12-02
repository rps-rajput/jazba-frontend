import { apiRequest } from "./apiClient";
import type { MembershipSummary } from "../types/members";

export type EnrollPayload = {
  member_id: string;
  plan_id: string;
  start_date: string;
  discount_amount?: string;
};

export type RenewPayload = {
  plan_id: string;
  start_date: string;
  discount_amount?: string;
};

export type UpgradePayload = {
  plan_id: string;
  /** Extra discount on top of the pro-rated credit. */
  discount_amount?: string;
  /** Owner/manager only: lower the computed credit. */
  credit_override?: string;
};

export type UpgradeQuote = {
  old_membership: {
    id: string;
    plan_name: string;
    start_date: string;
    end_date: string;
    status: string;
    agreed_price: string;
    amount_paid: string;
    total_days: number;
    used_days: number;
    unused_days: number;
    used_value: string;
  };
  new_plan: {
    id: string;
    name: string;
    duration_unit: string;
    duration_value: number;
    price: string;
  };
  start_date: string;
  end_date: string;
  credit_computed: string;
  credit_applied: string;
  extra_discount: string;
  base_price: string;
  discount_amount: string;
  amount_to_pay: string;
  can_override_credit: boolean;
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

export async function previewUpgrade(
  gymId: string,
  membershipId: string,
  params: { planId: string; discountAmount?: string; creditOverride?: string },
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ plan_id: params.planId });
  if (params.discountAmount) query.set("discount_amount", params.discountAmount);
  if (params.creditOverride) query.set("credit_override", params.creditOverride);
  return apiRequest<UpgradeQuote>(
    `/api/v1/gyms/${gymId}/memberships/${membershipId}/upgrade-preview?${query.toString()}`,
    { signal },
  );
}

export async function upgradeMembership(
  gymId: string,
  membershipId: string,
  payload: UpgradePayload,
  signal?: AbortSignal,
) {
  return apiRequest<MembershipSummary>(
    `/api/v1/gyms/${gymId}/memberships/${membershipId}/upgrade`,
    {
      method: "POST",
      body: payload,
      signal,
    },
  );
}
