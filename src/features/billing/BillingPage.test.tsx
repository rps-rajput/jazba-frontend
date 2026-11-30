import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthContext, type AuthContextValue } from "../auth/authContext";
import type { AuthProfile } from "../../types/auth";
import type { OwnerBillingSummary, OwnerInvoice, OwnerPayment } from "../../types/billing";
import { BillingPage } from "./BillingPage";

const summary: OwnerBillingSummary = {
  gym_id: "g1",
  operational_status: "active",
  subscription: {
    id: "s1",
    status: "active",
    subscription_plan_id: "p1",
    subscription_plan_name: "Standard",
    billing_interval: "monthly",
    next_subscription_plan_id: null,
    next_subscription_plan_name: null,
    next_billing_interval: null,
    next_assignment_effective_from: null,
    trial_started_at: null,
    trial_ends_at: null,
    current_period_start_date: "2026-11-01",
    current_period_end_date: "2026-11-30",
    trial_expired: false,
    paid_period_expired: false,
  },
  live_active_member_count: 12,
  live_active_member_as_of_date: "2026-11-29",
  latest_invoice: null,
};

const invoice: OwnerInvoice = {
  id: "inv-1",
  gym_id: "g1",
  invoice_number: "SI00000001",
  status: "partially_paid",
  billing_interval: "monthly",
  period_start_date: "2026-11-01",
  period_end_date: "2026-11-30",
  member_count_basis: "live_at_generation",
  member_count_value: 12,
  member_count_as_of_date: "2026-11-01",
  pricing_source_type: "plan_default",
  pricing_source_name: "Standard v1",
  billing_formula: "fixed_plus_overage",
  included_member_threshold: 10,
  fixed_price_amount: "900.00",
  additional_member_rate: "15.00",
  additional_member_count: 2,
  additional_member_charge: "30.00",
  minimum_charge_amount: null,
  minimum_charge_was_applied: false,
  onboarding_fee_amount: "100.00",
  subtotal_amount: "930.00",
  total_amount: "1030.00",
  amount_paid_total: "250.00",
  outstanding_amount: "780.00",
  currency_code: "INR",
  due_date: "2026-11-08",
  issued_at: "2026-11-01T10:00:00+00:00",
  paid_at: null,
  overdue: false,
  payment_terms: "net_7",
};

const payment: OwnerPayment = {
  id: "pay-1",
  invoice_id: "inv-1",
  gym_id: "g1",
  amount: "250.00",
  currency_code: "INR",
  paid_at: "2026-11-02T12:00:00+00:00",
  reference: "NEFT-1",
  note: "partial",
};

vi.mock("../../services/billingService", () => ({
  fetchBillingSummary: vi.fn(async () => ({
    data: { ...summary, latest_invoice: invoice },
  })),
  listBillingInvoices: vi.fn(async () => ({ data: { items: [invoice] } })),
  listBillingPayments: vi.fn(async () => ({ data: { items: [payment] } })),
}));

function ownerProfile(): AuthProfile {
  return {
    user: {
      id: "u1",
      auth_user_id: "a1",
      email: "owner@example.test",
      full_name: "Owner",
      phone: null,
      status: "active",
      is_platform_admin: false,
    },
    memberships: [],
    current_gym: {
      id: "g1",
      name: "Alpha Gym",
      status: "active",
      timezone: "Asia/Kolkata",
      currency_code: "INR",
      role: "GYM_OWNER",
      branch_id: "b1",
      membership_id: "m1",
    },
    onboarding_required: false,
    is_platform_admin: false,
  };
}

function authValue(role: "GYM_OWNER" | "GYM_EMPLOYEE" = "GYM_OWNER"): AuthContextValue {
  const profile = ownerProfile();
  if (profile.current_gym) profile.current_gym.role = role;
  return {
    status: "ready",
    session: null,
    profile,
    error: null,
    accessToken: "token",
    onboardingRequired: false,
    passwordRecovery: false,
    inviteAccept: false,
    isConfigured: true,
    isPlatformAdmin: false,
    modules: {},
    permissions: [],
    signIn: vi.fn(),
    signUp: vi.fn(),
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
    clearPasswordRecovery: vi.fn(),
    clearInviteAccept: vi.fn(),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
  };
}

describe("BillingPage", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders owner billing summary and invoice history", async () => {
    render(
      <AuthContext.Provider value={authValue("GYM_OWNER")}>
        <MemoryRouter initialEntries={["/billing"]}>
          <BillingPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Standard")).toBeTruthy();
    });
    expect(screen.getByText("Active (commercial period)")).toBeTruthy();
    expect(screen.getByText("Live active members").parentElement?.textContent).toContain(
      "12",
    );
    expect(screen.getByRole("link", { name: "SI00000001" })).toBeTruthy();
    expect(screen.getAllByText(/Partially paid/i).length).toBeGreaterThan(0);
    expect(screen.queryByText("issued_by_user_id")).toBeNull();
    expect(screen.queryByText("Record payment")).toBeNull();
  });

  it("blocks employees from billing", () => {
    render(
      <AuthContext.Provider value={authValue("GYM_EMPLOYEE")}>
        <MemoryRouter initialEntries={["/billing"]}>
          <BillingPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );
    expect(
      screen.getByText(/Gym owner access is required/i),
    ).toBeTruthy();
  });

  it("surfaces independent trial and paid-period expiry badges", async () => {
    const { fetchBillingSummary } = await import("../../services/billingService");
    vi.mocked(fetchBillingSummary).mockResolvedValueOnce({
      data: {
        ...summary,
        subscription: {
          ...summary.subscription!,
          trial_started_at: "2026-10-01T00:00:00+00:00",
          trial_ends_at: "2026-10-08T00:00:00+00:00",
          trial_expired: true,
          paid_period_expired: true,
          current_period_start_date: "2026-10-01",
          current_period_end_date: "2026-10-31",
        },
        latest_invoice: { ...invoice, overdue: true },
      },
      meta: {},
    });

    render(
      <AuthContext.Provider value={authValue("GYM_OWNER")}>
        <MemoryRouter initialEntries={["/billing"]}>
          <BillingPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Paid period ended")).toBeTruthy();
    });
    expect(screen.getByText("Trial ended")).toBeTruthy();
    expect(screen.getByText("Invoice overdue")).toBeTruthy();
    expect(screen.getByText("active")).toBeTruthy();
    expect(
      screen.getByText(/independent visibility signals/i),
    ).toBeTruthy();
  });
});
