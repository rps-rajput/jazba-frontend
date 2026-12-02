import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiClientError } from "../../services/apiClient";
import type {
  PlatformGym,
  PlatformGymSubscription,
  PlatformSubscriptionInvoice,
  SubscriptionPlan,
} from "../../services/platformService";
import { PlatformBillingPage } from "./PlatformBillingPage";
import { PlatformAuthTree, platformAuthValue } from "./platformTestUtils";
import { RequirePlatformAdmin } from "../auth/RequirePlatformAdmin";

const fetchPlatformGyms = vi.fn();
const fetchPlatformGymSubscription = vi.fn();
const listPlatformGymInvoices = vi.fn();
const fetchSubscriptionPlans = vi.fn();
const putPlatformGymSubscription = vi.fn();
const activatePlatformGymTrial = vi.fn();
const activatePlatformGymPaid = vi.fn();
const renewPlatformGymSubscription = vi.fn();

vi.mock("../../services/platformService", () => ({
  fetchPlatformGyms: (...args: unknown[]) => fetchPlatformGyms(...args),
  fetchPlatformGymSubscription: (...args: unknown[]) =>
    fetchPlatformGymSubscription(...args),
  listPlatformGymInvoices: (...args: unknown[]) => listPlatformGymInvoices(...args),
  fetchSubscriptionPlans: (...args: unknown[]) => fetchSubscriptionPlans(...args),
  putPlatformGymSubscription: (...args: unknown[]) => putPlatformGymSubscription(...args),
  activatePlatformGymTrial: (...args: unknown[]) => activatePlatformGymTrial(...args),
  activatePlatformGymPaid: (...args: unknown[]) => activatePlatformGymPaid(...args),
  renewPlatformGymSubscription: (...args: unknown[]) =>
    renewPlatformGymSubscription(...args),
}));

const gym: PlatformGym = {
  id: "gym-1",
  name: "Alpha Gym",
  status: "active",
  phone: null,
  email: null,
  city: "Pune",
  state: null,
  timezone: "Asia/Kolkata",
  currency_code: "INR",
  created_at: null,
  live_active_members: 12,
  as_of_date: "2026-11-29",
  owner: null,
  modules: [],
  support_access: { read_only: false, required: false },
};

const subscription: PlatformGymSubscription = {
  id: "sub-1",
  gym_id: "gym-1",
  status: "configured",
  subscription_plan_id: "plan-1",
  billing_interval: "monthly",
  next_subscription_plan_id: null,
  next_billing_interval: null,
  next_assignment_effective_from: null,
  trial_duration_days_applied: null,
  trial_started_at: null,
  trial_ends_at: null,
  current_period_start_date: null,
  current_period_end_date: null,
  started_at: null,
  cancelled_at: null,
  ended_at: null,
  created_at: null,
  trial_expired: false,
  paid_period_expired: false,
};

const invoice: PlatformSubscriptionInvoice = {
  id: "inv-1",
  gym_id: "gym-1",
  gym_subscription_id: "sub-1",
  invoice_number: "SI00000001",
  status: "issued",
  billing_interval: "monthly",
  period_start_date: "2026-11-01",
  period_end_date: "2026-11-30",
  member_count_basis: "live_at_generation",
  member_count_value: 12,
  member_count_measured_at: "2026-11-01T00:00:00Z",
  member_count_as_of_date: "2026-11-01",
  pricing_source_type: "plan_default",
  pricing_source_id: "rule-1",
  pricing_source_name: "Standard v1",
  billing_formula: "fixed_plus_overage",
  included_member_threshold: 10,
  fixed_price_amount: "900.00",
  additional_member_rate: "15.00",
  additional_member_count: 2,
  additional_member_charge: "30.00",
  minimum_charge_amount: null,
  minimum_charge_was_applied: false,
  onboarding_fee_amount: null,
  subtotal_amount: "930.00",
  total_amount: "930.00",
  amount_paid_total: "0.00",
  outstanding_amount: "930.00",
  currency_code: "INR",
  due_date: "2026-11-08",
  issued_at: "2026-11-01T10:00:00+00:00",
  paid_at: null,
  overdue: true,
  payment_terms: "net_7",
  issued_by_user_id: "admin-1",
};

const plan: SubscriptionPlan = {
  id: "plan-1",
  name: "Standard",
  description: null,
  is_active: true,
  employee_seat_limit: null,
  branch_limit: null,
  onboarding_fee: null,
  created_at: null,
};

function renderBilling(path: string, auth = platformAuthValue()) {
  return render(
    <PlatformAuthTree value={auth} initialEntries={[path]}>
      <Routes>
        <Route element={<RequirePlatformAdmin />}>
          <Route path="/platform/billing" element={<PlatformBillingPage />} />
          <Route path="/platform/billing/:gymId" element={<PlatformBillingPage />} />
          <Route
            path="/platform/billing/:gymId/invoices/:invoiceId"
            element={<p>invoice detail</p>}
          />
        </Route>
      </Routes>
    </PlatformAuthTree>,
  );
}

describe("PlatformBillingPage", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchPlatformGyms.mockReset();
    fetchPlatformGymSubscription.mockReset();
    listPlatformGymInvoices.mockReset();
    fetchSubscriptionPlans.mockReset();
    putPlatformGymSubscription.mockReset();
    activatePlatformGymTrial.mockReset();
    activatePlatformGymPaid.mockReset();
    renewPlatformGymSubscription.mockReset();

    fetchSubscriptionPlans.mockResolvedValue({ data: { items: [plan] } });
    fetchPlatformGyms.mockResolvedValue({
      data: { items: [gym], page: 1, page_size: 20, total: 1 },
    });
    fetchPlatformGymSubscription.mockResolvedValue({
      data: { subscription },
    });
    listPlatformGymInvoices.mockResolvedValue({ data: { items: [invoice] } });
  });

  it("rejects non-admin direct route access", () => {
    renderBilling("/platform/billing", platformAuthValue({ isPlatformAdmin: false }));
    expect(
      screen.getByText(/Platform Super Admin access is required/i),
    ).toBeTruthy();
  });

  it("lists gyms for billing selection", async () => {
    renderBilling("/platform/billing");
    await waitFor(() => {
      expect(screen.getByText("Alpha Gym")).toBeTruthy();
    });
    expect(screen.getByRole("link", { name: "Open billing" })).toHaveAttribute(
      "href",
      "/platform/billing/gym-1",
    );
  });

  it("shows empty gym list", async () => {
    fetchPlatformGyms.mockResolvedValue({
      data: { items: [], page: 1, page_size: 20, total: 0 },
    });
    renderBilling("/platform/billing");
    await waitFor(() => {
      expect(screen.getByText(/No gyms found/i)).toBeTruthy();
    });
  });

  it("loads gym subscription, invoices, and overdue copy", async () => {
    renderBilling("/platform/billing/gym-1");
    await waitFor(() => {
      expect(screen.getByText("Commercial subscription")).toBeTruthy();
    });
    expect(screen.getByText("Configured")).toBeTruthy();
    expect(screen.getByRole("link", { name: "SI00000001" })).toBeTruthy();
    expect(screen.getAllByText(/Overdue/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/no automatic suspension/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Activate trial" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Activate paid period" })).toBeTruthy();
    expect(screen.queryByText(/Cancel subscription/i)).toBeNull();
  });

  it("shows error with retry", async () => {
    fetchPlatformGymSubscription.mockRejectedValue(
      new ApiClientError(500, "SERVER", "Billing failed"),
    );
    renderBilling("/platform/billing/gym-1");
    await waitFor(() => {
      expect(screen.getByText("Billing failed")).toBeTruthy();
    });
    fetchPlatformGymSubscription.mockResolvedValue({ data: { subscription } });
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => {
      expect(screen.getByText("Commercial subscription")).toBeTruthy();
    });
  });

  it("activates trial with reason", async () => {
    activatePlatformGymTrial.mockResolvedValue({
      data: { subscription: { ...subscription, status: "trialing" } },
    });
    renderBilling("/platform/billing/gym-1");
    await waitFor(() => screen.getByText("Commercial subscription"));
    const reasons = screen.getAllByLabelText(/^reason/i);
    await userEvent.type(reasons[1]!, "Start trial for Alpha");
    await userEvent.click(screen.getByRole("button", { name: "Activate trial" }));
    await waitFor(() => {
      expect(activatePlatformGymTrial).toHaveBeenCalled();
    });
    const body = activatePlatformGymTrial.mock.calls[0]?.[1] as {
      reason: string;
      idempotency_key: string;
    };
    expect(body.reason).toBe("Start trial for Alpha");
    expect(body.idempotency_key).toMatch(/^trial-/);
  });

  it("surfaces trial and paid-period expiry visibility without implying enforcement", async () => {
    fetchPlatformGymSubscription.mockResolvedValue({
      data: {
        subscription: {
          ...subscription,
          status: "active",
          trial_started_at: "2026-10-01T00:00:00Z",
          trial_ends_at: "2026-10-08T00:00:00Z",
          trial_expired: true,
          current_period_start_date: "2026-10-01",
          current_period_end_date: "2026-10-31",
          paid_period_expired: true,
        },
      },
    });
    renderBilling("/platform/billing/gym-1");
    await waitFor(() => {
      expect(screen.getByText(/paid period ended/i)).toBeTruthy();
    });
    expect(screen.getByText(/trial ended/i)).toBeTruthy();
    expect(
      screen.getByText(/independent visibility flags/i),
    ).toBeTruthy();
    expect(screen.getByText(/do not change operational gym status/i)).toBeTruthy();
  });
});
