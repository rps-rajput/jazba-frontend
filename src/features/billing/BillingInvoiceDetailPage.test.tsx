import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthContext, type AuthContextValue } from "../auth/authContext";
import type { AuthProfile } from "../../types/auth";
import type { OwnerInvoice, OwnerPayment } from "../../types/billing";
import { BillingInvoiceDetailPage } from "./BillingInvoiceDetailPage";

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
  overdue: true,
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
  note: null,
};

vi.mock("../../services/billingService", () => ({
  getBillingInvoice: vi.fn(async () => ({ data: { invoice } })),
  listBillingPayments: vi.fn(async () => ({ data: { items: [payment] } })),
}));

function authValue(): AuthContextValue {
  const profile: AuthProfile = {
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

describe("BillingInvoiceDetailPage", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("renders invoice snapshot and related payments", async () => {
    render(
      <AuthContext.Provider value={authValue()}>
        <MemoryRouter initialEntries={["/billing/invoices/inv-1"]}>
          <Routes>
            <Route
              path="/billing/invoices/:invoiceId"
              element={<BillingInvoiceDetailPage />}
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText("SI00000001")).toBeTruthy();
    });
    expect(screen.getByText(/Live count at invoice issue/i)).toBeTruthy();
    expect(screen.getByText("INR 1030.00")).toBeTruthy();
    expect(screen.getByText(/Overdue \(informational; no auto-suspend\)/i)).toBeTruthy();
    expect(screen.getByText("NEFT-1")).toBeTruthy();
    expect(screen.queryByText("idempotency_key")).toBeNull();
    expect(screen.queryByText("Record payment")).toBeNull();
  });
});
