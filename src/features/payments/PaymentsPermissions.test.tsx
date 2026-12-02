import { cleanup, render, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RequirePermission } from "../auth/RequirePermission";
import { GymAuthTree, gymAuthValue, gymProfile } from "../auth/gymAuthTestUtils";
import { DuesPage } from "./DuesPage";
import { PaymentsHistoryPage } from "./PaymentsHistoryPage";

const listPaymentDues = vi.fn();
const listPayments = vi.fn();
const reversePayment = vi.fn();

vi.mock("../../services/paymentService", () => ({
  listPaymentDues: (...args: unknown[]) => listPaymentDues(...args),
  listPayments: (...args: unknown[]) => listPayments(...args),
  reversePayment: (...args: unknown[]) => reversePayment(...args),
}));

describe("Payments permission controls", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    listPaymentDues.mockReset();
    listPayments.mockReset();
    reversePayment.mockReset();
    listPaymentDues.mockResolvedValue({
      data: {
        items: [
          {
            membership_id: "ms-1",
            member_id: "m1",
            full_name: "Ada",
            member_code: "M00001",
            phone: "999",
            plan_name: "Monthly",
            membership_status: "active",
            end_date: "2026-01-31",
            amount_due: "1000.00",
            amount_paid: "0.00",
            amount_outstanding: "1000.00",
            is_active: true,
          },
        ],
      },
      meta: {},
    });
    listPayments.mockResolvedValue({
      data: {
        items: [
          {
            id: "pay-1",
            receipt_number: "R-1",
            paid_at: "2026-01-02T00:00:00Z",
            amount: "100.00",
            method: "cash",
            status: "recorded",
            member_id: "m1",
            member_code: "M00001",
            full_name: "Ada",
          },
        ],
      },
      meta: {},
    });
  });

  it("record-payment control on dues requires payments.record", async () => {
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["payments.view"],
        })}
      >
        <DuesPage />
      </GymAuthTree>,
    );
    expect(await screen.findByText(/Ada \(M00001\)/)).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Record payment/i })).toBeNull();
    expect(screen.getByRole("button", { name: /^WhatsApp$/i })).toBeDisabled();

    cleanup();
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["payments.view", "payments.record"],
        })}
      >
        <DuesPage />
      </GymAuthTree>,
    );
    expect(await screen.findByRole("link", { name: /Record payment/i })).toBeTruthy();
  });

  it("reverse remains owner-only on payment history", async () => {
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["payments.view", "payments.record"],
        })}
      >
        <PaymentsHistoryPage />
      </GymAuthTree>,
    );
    await screen.findByText("R-1");
    expect(screen.queryByRole("button", { name: /Reverse/i })).toBeNull();

    cleanup();
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_OWNER"),
          permissions: [],
        })}
      >
        <PaymentsHistoryPage />
      </GymAuthTree>,
    );
    expect(await screen.findByRole("button", { name: /Reverse/i })).toBeTruthy();
  });

  it("payment view routes remain gated by payments.view", () => {
    render(
      <GymAuthTree
        initialEntries={["/payments/dues"]}
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["members.view"],
          modules: { core_ops: true },
        })}
      >
        <Routes>
          <Route element={<RequirePermission permission="payments.view" />}>
            <Route path="/payments/dues" element={<DuesPage />} />
          </Route>
        </Routes>
      </GymAuthTree>,
    );
    expect(screen.queryByRole("heading", { name: /Pending dues/i })).toBeNull();
    expect(screen.getByText(/You do not have access/i)).toBeTruthy();
  });
});
