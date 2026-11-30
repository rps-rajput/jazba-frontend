/** Owner billing types matching P4-M3-E owner serializers. */

export type OwnerSubscriptionSummary = {
  id: string;
  status: string;
  subscription_plan_id: string;
  subscription_plan_name: string | null;
  billing_interval: string;
  next_subscription_plan_id: string | null;
  next_subscription_plan_name: string | null;
  next_billing_interval: string | null;
  next_assignment_effective_from: string | null;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  current_period_start_date: string | null;
  current_period_end_date: string | null;
  /** Derived M4-D visibility flag; does not block access or change ops status. */
  trial_expired: boolean;
  /** Derived M4-D visibility flag; independent of invoice overdue and gyms.status. */
  paid_period_expired: boolean;
};

export type OwnerInvoice = {
  id: string;
  gym_id: string;
  invoice_number: string;
  status: string;
  billing_interval: string;
  period_start_date: string;
  period_end_date: string;
  member_count_basis: string;
  member_count_value: number;
  member_count_as_of_date: string;
  pricing_source_type: string;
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
};

export type OwnerPayment = {
  id: string;
  invoice_id: string;
  gym_id: string;
  amount: string;
  currency_code: string;
  paid_at: string;
  reference: string | null;
  note: string | null;
};

export type OwnerBillingSummary = {
  gym_id: string;
  operational_status: string;
  subscription: OwnerSubscriptionSummary | null;
  live_active_member_count: number;
  live_active_member_as_of_date: string;
  latest_invoice: OwnerInvoice | null;
};
