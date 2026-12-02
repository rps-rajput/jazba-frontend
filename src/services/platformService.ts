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
  address_line?: string | null;
  city: string | null;
  state: string | null;
  pin_code?: string | null;
  timezone: string;
  currency_code: string;
  financial_year_start_month?: number | null;
  opening_date?: string | null;
  created_at: string | null;
  live_active_members: number;
  as_of_date: string;
  owner: PlatformGymOwner | null;
  modules: PlatformModule[];
  support_access?: { read_only: boolean; required: boolean; active?: boolean };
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

export type PlatformGymCreatePayload = {
  name: string;
  owner_email: string;
  owner_full_name: string;
  owner_phone: string;
  phone: string;
  email?: string;
  address_line?: string;
  city?: string;
  state?: string;
  pin_code?: string;
  timezone?: string;
  currency_code: string;
  financial_year_start_month?: number;
  opening_date: string;
  reason: string;
};

export type PlatformGymCreateResult = PlatformGym & {
  owner_membership_status?: string;
  invite_email_sent?: boolean;
  invite_email_error?: string;
};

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

export async function createPlatformGym(payload: PlatformGymCreatePayload) {
  return apiRequest<PlatformGymCreateResult>("/api/v1/platform/gyms", {
    method: "POST",
    body: payload,
  });
}

export type PlatformGymUpdatePayload = {
  reason: string;
  name?: string;
  phone?: string | null;
  email?: string | null;
  address_line?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  timezone?: string;
  currency_code?: string;
  financial_year_start_month?: number;
  opening_date?: string | null;
  owner_full_name?: string | null;
  owner_phone?: string | null;
  owner_email?: string | null;
};

export type PlatformGymUpdateResult = PlatformGym & {
  owner_membership_status?: string;
  invite_email_sent?: boolean;
  invite_email_error?: string;
};

export async function updatePlatformGym(gymId: string, payload: PlatformGymUpdatePayload) {
  return apiRequest<PlatformGymUpdateResult>(`/api/v1/platform/gyms/${gymId}`, {
    method: "PATCH",
    body: payload,
  });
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

export type SubscriptionPlan = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  employee_seat_limit: number | null;
  branch_limit: number | null;
  onboarding_fee: string | null;
  created_at: string | null;
};

export type PricingRule = {
  id: string;
  subscription_plan_id: string;
  name: string;
  billing_formula: string;
  included_member_threshold: number;
  monthly_fixed_price: string;
  quarterly_fixed_price: string;
  monthly_additional_member_rate: string;
  quarterly_additional_member_rate: string;
  minimum_charge: string | null;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean;
  version: number;
  supersedes_rule_id: string | null;
};

export type GymPricingOverride = {
  id: string;
  gym_id: string;
  subscription_plan_id: string;
  reason: string;
  billing_formula: string;
  included_member_threshold: number;
  monthly_fixed_price: string;
  quarterly_fixed_price: string;
  monthly_additional_member_rate: string;
  quarterly_additional_member_rate: string;
  minimum_charge: string | null;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean;
};

export async function fetchSubscriptionPlans(
  options: { activeOnly?: boolean } = {},
  signal?: AbortSignal,
) {
  return apiRequest<{ items: SubscriptionPlan[] }>(
    withQuery("/api/v1/platform/subscription-plans", {
      active_only: options.activeOnly,
    }),
    { method: "GET", signal },
  );
}

export async function createSubscriptionPlan(body: {
  name: string;
  description?: string;
  employee_seat_limit?: number | null;
  branch_limit?: number | null;
  onboarding_fee?: string | null;
  is_active?: boolean;
}) {
  return apiRequest<SubscriptionPlan>("/api/v1/platform/subscription-plans", {
    method: "POST",
    body,
  });
}

export async function updateSubscriptionPlan(
  planId: string,
  body: {
    name?: string;
    description?: string | null;
    employee_seat_limit?: number | null;
    branch_limit?: number | null;
    onboarding_fee?: string | null;
    is_active?: boolean;
  },
) {
  return apiRequest<SubscriptionPlan>(`/api/v1/platform/subscription-plans/${planId}`, {
    method: "PATCH",
    body,
  });
}

export async function fetchPricingRules(
  options: { subscriptionPlanId?: string; activeOnly?: boolean } = {},
  signal?: AbortSignal,
) {
  return apiRequest<{ items: PricingRule[] }>(
    withQuery("/api/v1/platform/pricing-rules", {
      subscription_plan_id: options.subscriptionPlanId,
      active_only: options.activeOnly,
    }),
    { method: "GET", signal },
  );
}

export async function createPricingRule(body: {
  subscription_plan_id: string;
  name: string;
  included_member_threshold: number;
  monthly_fixed_price: string;
  quarterly_fixed_price: string;
  monthly_additional_member_rate: string;
  quarterly_additional_member_rate: string;
  minimum_charge?: string | null;
  effective_from: string;
  effective_to?: string | null;
  supersede_active?: boolean;
}) {
  return apiRequest<PricingRule>("/api/v1/platform/pricing-rules", {
    method: "POST",
    body,
  });
}

export async function updatePricingRule(
  ruleId: string,
  body: {
    name?: string;
    included_member_threshold?: number;
    monthly_fixed_price?: string;
    quarterly_fixed_price?: string;
    monthly_additional_member_rate?: string;
    quarterly_additional_member_rate?: string;
    minimum_charge?: string | null;
    effective_from?: string;
    effective_to?: string | null;
    is_active?: boolean;
  },
) {
  return apiRequest<PricingRule>(`/api/v1/platform/pricing-rules/${ruleId}`, {
    method: "PATCH",
    body,
  });
}

export async function createGymPricingOverride(body: {
  gym_id: string;
  subscription_plan_id: string;
  reason: string;
  included_member_threshold: number;
  monthly_fixed_price: string;
  quarterly_fixed_price: string;
  monthly_additional_member_rate: string;
  quarterly_additional_member_rate: string;
  minimum_charge?: string | null;
  effective_from: string;
  effective_to?: string | null;
}) {
  return apiRequest<GymPricingOverride>("/api/v1/platform/gym-pricing-overrides", {
    method: "POST",
    body,
  });
}

/** P4-M3 Super Admin commercial subscription / invoice types. */
export type PlatformGymSubscription = {
  id: string;
  gym_id: string;
  status: string;
  subscription_plan_id: string;
  billing_interval: string;
  next_subscription_plan_id: string | null;
  next_billing_interval: string | null;
  next_assignment_effective_from: string | null;
  trial_duration_days_applied: number | null;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  current_period_start_date: string | null;
  current_period_end_date: string | null;
  started_at: string | null;
  cancelled_at: string | null;
  ended_at: string | null;
  created_at: string | null;
  /** Derived M4-D visibility flag; does not block access or change ops status. */
  trial_expired: boolean;
  /** Derived M4-D visibility flag; independent of invoice overdue and gyms.status. */
  paid_period_expired: boolean;
};

export type PlatformSubscriptionInvoice = {
  id: string;
  gym_id: string;
  gym_subscription_id: string;
  invoice_number: string;
  status: string;
  billing_interval: string;
  period_start_date: string;
  period_end_date: string;
  member_count_basis: string;
  member_count_value: number;
  member_count_measured_at: string;
  member_count_as_of_date: string;
  pricing_source_type: string;
  pricing_source_id: string | null;
  pricing_source_name: string | null;
  billing_formula: string;
  included_member_threshold: number;
  fixed_price_amount: string;
  additional_member_rate: string;
  additional_member_count: number;
  additional_member_charge: string;
  minimum_charge_amount: string | null;
  minimum_charge_was_applied: boolean;
  onboarding_fee_amount: string | null;
  subtotal_amount: string;
  total_amount: string;
  amount_paid_total: string;
  outstanding_amount: string;
  currency_code: string;
  due_date: string;
  issued_at: string;
  paid_at: string | null;
  overdue: boolean;
  payment_terms: string;
  issued_by_user_id: string;
};

export type PlatformSubscriptionPayment = {
  id: string;
  invoice_id: string;
  gym_id: string;
  gym_subscription_id: string;
  amount: string;
  currency_code: string;
  paid_at: string;
  reference: string | null;
  note: string | null;
  idempotency_key: string;
  recorded_by_user_id: string;
  created_at: string | null;
};

export async function fetchPlatformGymSubscription(gymId: string, signal?: AbortSignal) {
  return apiRequest<{ subscription: PlatformGymSubscription | null }>(
    `/api/v1/platform/gyms/${gymId}/subscription`,
    { method: "GET", signal },
  );
}

export async function putPlatformGymSubscription(
  gymId: string,
  body: {
    subscription_plan_id: string;
    billing_interval: "monthly" | "quarterly" | string;
    reason: string;
  },
) {
  return apiRequest<{ subscription: PlatformGymSubscription }>(
    `/api/v1/platform/gyms/${gymId}/subscription`,
    { method: "PUT", body },
  );
}

export async function activatePlatformGymTrial(
  gymId: string,
  body: { reason: string; duration_days?: number; idempotency_key?: string },
) {
  return apiRequest<{ subscription: PlatformGymSubscription }>(
    `/api/v1/platform/gyms/${gymId}/subscription/activate-trial`,
    { method: "POST", body },
  );
}

/** Durable commercial period summary (P4-M4). Present after M4 activate/renew. */
export type PlatformBillingPeriod = {
  id: string;
  gym_id: string;
  gym_subscription_id: string;
  period_start_date: string;
  period_end_date: string;
  billing_timezone: string;
  billing_mode: string;
  lifecycle_state: string;
  failure_stage: string | null;
  last_error_code: string | null;
  attempt_count: number;
  opened_at: string | null;
  ended_at: string | null;
  snapshot_finalized_at: string | null;
  invoice_issued_at: string | null;
};

export type PlatformPaidPeriodResult = {
  subscription: PlatformGymSubscription;
  /** Present for M3 live issuance; null under M4 period-end mode. */
  invoice: PlatformSubscriptionInvoice | null;
  /** Present when a durable ledger period was opened or replayed. */
  billing_period: PlatformBillingPeriod | null;
  idempotent_replay: boolean;
};

export async function activatePlatformGymPaid(
  gymId: string,
  body: { reason: string; idempotency_key?: string },
) {
  return apiRequest<PlatformPaidPeriodResult>(
    `/api/v1/platform/gyms/${gymId}/subscription/activate-paid`,
    {
      method: "POST",
      body,
    },
  );
}

export async function renewPlatformGymSubscription(
  gymId: string,
  body: { reason: string; idempotency_key?: string },
) {
  return apiRequest<PlatformPaidPeriodResult>(
    `/api/v1/platform/gyms/${gymId}/subscription/renew`,
    {
      method: "POST",
      body,
    },
  );
}

export async function listPlatformGymInvoices(gymId: string, signal?: AbortSignal) {
  return apiRequest<{ items: PlatformSubscriptionInvoice[] }>(
    `/api/v1/platform/gyms/${gymId}/subscription/invoices`,
    { method: "GET", signal },
  );
}

export async function fetchPlatformSubscriptionInvoice(
  invoiceId: string,
  signal?: AbortSignal,
) {
  return apiRequest<{ invoice: PlatformSubscriptionInvoice }>(
    `/api/v1/platform/subscription-invoices/${invoiceId}`,
    { method: "GET", signal },
  );
}

export async function listPlatformInvoicePayments(
  invoiceId: string,
  signal?: AbortSignal,
) {
  return apiRequest<{ items: PlatformSubscriptionPayment[] }>(
    `/api/v1/platform/subscription-invoices/${invoiceId}/payments`,
    { method: "GET", signal },
  );
}

export async function recordPlatformInvoicePayment(
  invoiceId: string,
  body: {
    amount: string;
    idempotency_key: string;
    paid_at?: string | null;
    reference?: string | null;
    note?: string | null;
  },
) {
  return apiRequest<{
    payment: PlatformSubscriptionPayment;
    invoice: PlatformSubscriptionInvoice;
    created: boolean;
  }>(`/api/v1/platform/subscription-invoices/${invoiceId}/payments`, {
    method: "POST",
    body,
  });
}
