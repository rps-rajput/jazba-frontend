import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GymAuthTree, gymAuthValue, gymProfile } from "../auth/gymAuthTestUtils";
import { ApiClientError } from "../../services/apiClient";
import { RequirePermission } from "../auth/RequirePermission";
import { MemberUpgradePage } from "./MemberUpgradePage";

const fetchMember = vi.fn();
const listPlans = vi.fn();
const previewUpgrade = vi.fn();
const upgradeMembership = vi.fn();

vi.mock("../../services/memberService", () => ({
  fetchMember: (...args: unknown[]) => fetchMember(...args),
}));
vi.mock("../../services/planService", () => ({
  listPlans: (...args: unknown[]) => listPlans(...args),
}));
vi.mock("../../services/membershipService", () => ({
  previewUpgrade: (...args: unknown[]) => previewUpgrade(...args),
  upgradeMembership: (...args: unknown[]) => upgradeMembership(...args),
}));

const monthly = {
  id: "ms-1",
  plan_id: "p-monthly",
  plan_name: "Monthly",
  duration_unit: "months",
  duration_value: 1,
  base_price: "1000.00",
  discount_amount: "0.00",
  agreed_price: "1000.00",
  start_date: "2026-12-01",
  end_date: "2026-12-30",
  status: "active",
  status_reason: null,
  enrolled_at: null,
};

const member = {
  id: "m1",
  gym_id: "g1",
  branch_id: "b1",
  member_code: "M00001",
  full_name: "Ada Member",
  phone: "9999999999",
  gender: null,
  date_of_birth: null,
  email: null,
  address_line: null,
  emergency_contact_name: null,
  emergency_contact_phone: null,
  notes: null,
  joining_date: "2026-12-01",
  is_active: true,
  created_by_user_id: null,
  created_at: null,
  updated_at: null,
  current_membership: monthly,
  membership_history: [monthly],
};

function plan(id: string, name: string, price: string, months: number) {
  return {
    id,
    name,
    description: null,
    duration_unit: "months",
    duration_value: months,
    price,
    currency_code: "INR",
    is_active: true,
  };
}

const quote = {
  old_membership: {
    id: "ms-1",
    plan_name: "Monthly",
    start_date: "2026-12-01",
    end_date: "2026-12-30",
    status: "active",
    agreed_price: "1000.00",
    amount_paid: "1000.00",
    total_days: 30,
    used_days: 10,
    unused_days: 20,
    used_value: "333.33",
  },
  new_plan: {
    id: "p-quarterly",
    name: "Quarterly",
    duration_unit: "months",
    duration_value: 3,
    price: "2700.00",
  },
  start_date: "2026-12-11",
  end_date: "2027-03-10",
  credit_computed: "666.67",
  credit_applied: "666.67",
  extra_discount: "0.00",
  base_price: "2700.00",
  discount_amount: "666.67",
  amount_to_pay: "2033.33",
  can_override_credit: false,
};

function renderUpgrade(permissions = ["memberships.enroll", "payments.record"]) {
  return render(
    <GymAuthTree
      initialEntries={["/members/m1/upgrade"]}
      value={gymAuthValue({
        profile: gymProfile("GYM_EMPLOYEE"),
        permissions,
        modules: { core_ops: true },
      })}
    >
      <Routes>
        <Route element={<RequirePermission permission="memberships.enroll" />}>
          <Route path="/members/:memberId/upgrade" element={<MemberUpgradePage />} />
        </Route>
        <Route path="/members/:memberId" element={<p>member detail</p>} />
      </Routes>
    </GymAuthTree>,
  );
}

describe("MemberUpgradePage", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchMember.mockReset();
    listPlans.mockReset();
    previewUpgrade.mockReset();
    upgradeMembership.mockReset();
    fetchMember.mockResolvedValue({ data: member, meta: {} });
    listPlans.mockResolvedValue({
      data: {
        items: [
          plan("p-monthly", "Monthly", "1000.00", 1),
          plan("p-basic", "Basic 15 days", "500.00", 0.5),
          plan("p-quarterly", "Quarterly", "2700.00", 3),
        ],
      },
      meta: {},
    });
    previewUpgrade.mockResolvedValue({ data: quote, meta: {} });
    upgradeMembership.mockResolvedValue({
      data: { ...monthly, id: "ms-2", plan_name: "Quarterly" },
      meta: {},
    });
  });

  it("lists only upgrade targets and shows the settlement", async () => {
    renderUpgrade();
    expect(await screen.findByTestId("upgrade-settlement")).toBeTruthy();
    const options = Array.from(
      (screen.getByLabelText(/New plan/i) as HTMLSelectElement).options,
    ).map((option) => option.textContent);
    expect(options).toHaveLength(1);
    expect(options[0]).toMatch(/Quarterly/);
    expect(screen.getByTestId("upgrade-credit").textContent).toMatch(/666\.67/);
    expect(screen.getByTestId("upgrade-to-pay").textContent).toMatch(/2033\.33/);
    expect(previewUpgrade).toHaveBeenCalledWith(
      "g1",
      "ms-1",
      expect.objectContaining({ planId: "p-quarterly" }),
      expect.anything(),
    );
  });

  it("upgrades and opens the payment prompt for the new membership", async () => {
    const user = userEvent.setup();
    renderUpgrade();
    await screen.findByTestId("upgrade-settlement");
    await user.click(screen.getByRole("button", { name: /^Upgrade plan$/i }));
    await waitFor(() => {
      expect(upgradeMembership).toHaveBeenCalledWith(
        "g1",
        "ms-1",
        expect.objectContaining({ plan_id: "p-quarterly" }),
      );
    });
    expect(await screen.findByText("member detail")).toBeTruthy();
  });

  it("blocks the upgrade while the current plan has pending dues", async () => {
    previewUpgrade.mockRejectedValue(
      new ApiClientError(
        409,
        "UPGRADE_BLOCKED_PENDING_DUES",
        "Collect the pending 250.00 on Monthly before upgrading.",
        [],
      ),
    );
    renderUpgrade();
    expect(await screen.findByTestId("upgrade-blocked")).toBeTruthy();
    expect(screen.getByText(/Collect the pending 250.00/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Record payment/i })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /^Upgrade plan$/i }).hasAttribute("disabled"),
    ).toBe(true);
  });

  it("only shows the credit override when the server allows it", async () => {
    previewUpgrade.mockResolvedValue({
      data: { ...quote, can_override_credit: true },
      meta: {},
    });
    renderUpgrade();
    const input = (await screen.findByLabelText(/Credit override/i)) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "500" } });
    await waitFor(() => {
      expect(previewUpgrade).toHaveBeenLastCalledWith(
        "g1",
        "ms-1",
        expect.objectContaining({ creditOverride: "500" }),
        expect.anything(),
      );
    });
  });

  it("directs members without a live plan to Renew or Enroll", async () => {
    fetchMember.mockResolvedValue({
      data: { ...member, current_membership: null, membership_history: [] },
      meta: {},
    });
    renderUpgrade();
    expect(await screen.findByText(/no active or upcoming plan/i)).toBeTruthy();
  });

  it("requires memberships.enroll", () => {
    renderUpgrade(["members.view"]);
    expect(screen.getByText(/You do not have access/i)).toBeTruthy();
  });
});
