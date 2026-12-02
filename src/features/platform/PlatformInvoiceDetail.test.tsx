import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  PlatformSubscriptionInvoice,
  PlatformSubscriptionPayment,
} from "../../services/platformService";
import { PlatformInvoiceDetail } from "./PlatformInvoiceDetail";
import { PlatformAuthTree } from "./platformTestUtils";

const fetchPlatformSubscriptionInvoice = vi.fn();
const listPlatformInvoicePayments = vi.fn();
const recordPlatformInvoicePayment = vi.fn();

vi.mock("../../services/platformService", () => ({
  fetchPlatformSubscriptionInvoice: (...args: unknown[]) =>
    fetchPlatformSubscriptionInvoice(...args),
  listPlatformInvoicePayments: (...args: unknown[]) =>
    listPlatformInvoicePayments(...args),
  recordPlatformInvoicePayment: (...args: unknown[]) =>
    recordPlatformInvoicePayment(...args),
}));

const invoice: PlatformSubscriptionInvoice = {
  id: "inv-1",
  gym_id: "gym-1",
  gym_subscription_id: "sub-1",
  invoice_number: "SI00000001",
  status: "partially_paid",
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
  amount_paid_total: "250.00",
  outstanding_amount: "680.00",
  currency_code: "INR",
  due_date: "2026-11-08",
  issued_at: "2026-11-01T10:00:00+00:00",
  paid_at: null,
  overdue: true,
  payment_terms: "net_7",
  issued_by_user_id: "admin-1-uuid",
};

const payment: PlatformSubscriptionPayment = {
  id: "pay-1",
  invoice_id: "inv-1",
  gym_id: "gym-1",
  gym_subscription_id: "sub-1",
  amount: "250.00",
  currency_code: "INR",
  paid_at: "2026-11-02T12:00:00+00:00",
  reference: "NEFT-1",
  note: "partial",
  idempotency_key: "pay-1",
  recorded_by_user_id: "admin-1-uuid",
  created_at: null,
};

function renderDetail() {
  return render(
    <PlatformAuthTree initialEntries={["/platform/billing/gym-1/invoices/inv-1"]}>
      <Routes>
        <Route
          path="/platform/billing/:gymId/invoices/:invoiceId"
          element={<PlatformInvoiceDetail />}
        />
        <Route path="/platform/billing/:gymId" element={<p>gym billing</p>} />
      </Routes>
    </PlatformAuthTree>,
  );
}

describe("PlatformInvoiceDetail", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchPlatformSubscriptionInvoice.mockReset();
    listPlatformInvoicePayments.mockReset();
    recordPlatformInvoicePayment.mockReset();
    fetchPlatformSubscriptionInvoice.mockResolvedValue({ data: { invoice } });
    listPlatformInvoicePayments.mockResolvedValue({ data: { items: [payment] } });
  });

  it("shows invoice detail, payments, and overdue note", async () => {
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText("SI00000001")).toBeTruthy();
    });
    expect(screen.getByText(/Partially paid/i)).toBeTruthy();
    expect(screen.getByText(/no auto-suspend/i)).toBeTruthy();
    expect(screen.getByText("NEFT-1")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Record payment" })).toBeTruthy();
  });

  it("records a manual payment", async () => {
    recordPlatformInvoicePayment.mockResolvedValue({
      data: {
        payment: { ...payment, id: "pay-2", amount: "680.00" },
        invoice: { ...invoice, status: "paid", outstanding_amount: "0.00" },
        created: true,
      },
    });
    renderDetail();
    await waitFor(() => screen.getByRole("button", { name: "Record payment" }));
    const amount = screen.getByLabelText(/^amount/i);
    await userEvent.clear(amount);
    await userEvent.type(amount, "680.00");
    await userEvent.click(screen.getByRole("button", { name: "Record payment" }));
    await waitFor(() => {
      expect(recordPlatformInvoicePayment).toHaveBeenCalled();
    });
    const [, body] = recordPlatformInvoicePayment.mock.calls[0] as [
      string,
      { amount: string; idempotency_key: string },
    ];
    expect(body.amount).toBe("680.00");
    expect(body.idempotency_key).toMatch(/^pay-/);
  });

  it("hides payment form when invoice is paid", async () => {
    fetchPlatformSubscriptionInvoice.mockResolvedValue({
      data: { invoice: { ...invoice, status: "paid", outstanding_amount: "0.00" } },
    });
    renderDetail();
    await waitFor(() => {
      expect(screen.getByText(/fully paid/i)).toBeTruthy();
    });
    expect(screen.queryByRole("button", { name: "Record payment" })).toBeNull();
  });
});
