import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RequirePermission } from "../auth/RequirePermission";
import { GymAuthTree, gymAuthValue, gymProfile } from "../auth/gymAuthTestUtils";
import { ApiClientError } from "../../services/apiClient";
import { MemberEnrollPage } from "./MemberEnrollPage";

const fetchMember = vi.fn();
const listPlans = vi.fn();
const enrollMembership = vi.fn();
const renewMembership = vi.fn();

vi.mock("../../services/memberService", () => ({
  fetchMember: (...args: unknown[]) => fetchMember(...args),
}));

vi.mock("../../services/planService", () => ({
  listPlans: (...args: unknown[]) => listPlans(...args),
}));

vi.mock("../../services/membershipService", () => ({
  enrollMembership: (...args: unknown[]) => enrollMembership(...args),
  renewMembership: (...args: unknown[]) => renewMembership(...args),
}));

const membership = {
  id: "ms-1",
  plan_id: "p1",
  plan_name: "Monthly",
  duration_unit: "months",
  duration_value: 1,
  base_price: "1000.00",
  discount_amount: "0.00",
  agreed_price: "1000.00",
  start_date: "2026-01-01",
  end_date: "2026-01-31",
  status: "active",
  status_reason: null,
  enrolled_at: "2026-01-01T00:00:00Z",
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
  joining_date: "2026-01-01",
  is_active: true,
  created_by_user_id: null,
  created_at: null,
  updated_at: null,
  current_membership: membership,
  membership_history: [membership],
};

const freshMember = { ...member, current_membership: null, membership_history: [] };

function renderOp(
  mode: "enroll" | "renew",
  permissions: string[],
  path: string,
) {
  const permission =
    mode === "enroll" ? "memberships.enroll" : "memberships.renew";
  return render(
    <GymAuthTree
      initialEntries={[path]}
      value={gymAuthValue({
        profile: gymProfile("GYM_EMPLOYEE"),
        permissions,
        modules: { core_ops: true },
      })}
    >
      <Routes>
        <Route element={<RequirePermission permission={permission} />}>
          <Route
            path={`/members/:memberId/${mode}`}
            element={<MemberEnrollPage mode={mode} />}
          />
        </Route>
        <Route path="/members/:memberId" element={<p>member detail</p>} />
      </Routes>
    </GymAuthTree>,
  );
}

describe("MemberEnrollPage enroll vs renew", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchMember.mockReset();
    listPlans.mockReset();
    enrollMembership.mockReset();
    renewMembership.mockReset();
    fetchMember.mockResolvedValue({ data: member, meta: {} });
    listPlans.mockResolvedValue({
      data: {
        items: [
          {
            id: "p1",
            name: "Monthly",
            description: null,
            duration_unit: "months",
            duration_value: 1,
            price: "1000.00",
            currency_code: "INR",
            is_active: true,
          },
        ],
      },
      meta: {},
    });
    enrollMembership.mockResolvedValue({ data: membership, meta: {} });
    renewMembership.mockResolvedValue({ data: membership, meta: {} });
  });

  it("enroll-only employee can enroll and calls enrollMembership only", async () => {
    const user = userEvent.setup();
    fetchMember.mockResolvedValue({ data: freshMember, meta: {} });
    renderOp("enroll", ["memberships.enroll"], "/members/m1/enroll");
    expect(await screen.findByRole("heading", { name: /Enroll member/i })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /^Enroll$/i }));
    await waitFor(() => {
      expect(enrollMembership).toHaveBeenCalledWith(
        "g1",
        expect.objectContaining({ member_id: "m1", plan_id: "p1" }),
      );
    });
    expect(renewMembership).not.toHaveBeenCalled();
  });

  it("renew-only employee can renew and calls renewMembership only", async () => {
    const user = userEvent.setup();
    renderOp("renew", ["memberships.renew"], "/members/m1/renew");
    expect(await screen.findByRole("heading", { name: /Renew membership/i })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /^Renew$/i }));
    await waitFor(() => {
      expect(renewMembership).toHaveBeenCalledWith(
        "g1",
        "ms-1",
        expect.objectContaining({ plan_id: "p1" }),
      );
    });
    expect(enrollMembership).not.toHaveBeenCalled();
  });

  it("enroll for a member with a live plan points to Upgrade instead of the form", async () => {
    renderOp("enroll", ["memberships.enroll"], "/members/m1/enroll");
    expect(await screen.findByTestId("enroll-already-enrolled")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Upgrade plan/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Enroll$/i })).toBeNull();
    expect(enrollMembership).not.toHaveBeenCalled();
  });

  it("renew defaults to the day after the current plan ends and has no membership dropdown", async () => {
    const future = {
      ...membership,
      start_date: "2099-01-01",
      end_date: "2099-01-31",
      status: "active",
    };
    fetchMember.mockResolvedValue({
      data: { ...member, current_membership: future, membership_history: [future] },
      meta: {},
    });
    renderOp("renew", ["memberships.renew"], "/members/m1/renew");
    await screen.findByRole("heading", { name: /Renew membership/i });
    expect(screen.queryByLabelText(/Membership to renew/i)).toBeNull();
    expect((screen.getByLabelText(/Start date/i) as HTMLInputElement).value).toBe("2099-02-01");
    // Same plan is allowed because it starts after the current one ends.
    const planSelect = screen.getByLabelText(/^Plan$/i) as HTMLSelectElement;
    expect(planSelect.value).toBe("p1");
    expect(screen.queryByTestId("renew-overlap-hint")).toBeNull();
  });

  it("renew with a start before the live plan ends warns and offers Upgrade", async () => {
    const future = {
      ...membership,
      start_date: "2099-01-01",
      end_date: "2099-01-31",
      status: "active",
    };
    fetchMember.mockResolvedValue({
      data: { ...member, current_membership: future, membership_history: [future] },
      meta: {},
    });
    renderOp("renew", ["memberships.renew", "memberships.enroll"], "/members/m1/renew");
    await screen.findByRole("heading", { name: /Renew membership/i });
    const start = screen.getByLabelText(/Start date/i);
    fireEvent.change(start, { target: { value: "2099-01-10" } });
    expect(await screen.findByTestId("renew-overlap-hint")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Renew$/i }).hasAttribute("disabled")).toBe(true);
  });

  it("employee with both permissions can access both operations", async () => {
    renderOp(
      "enroll",
      ["memberships.enroll", "memberships.renew"],
      "/members/m1/enroll",
    );
    expect(await screen.findByRole("heading", { name: /Enroll member/i })).toBeTruthy();
    cleanup();
    renderOp(
      "renew",
      ["memberships.enroll", "memberships.renew"],
      "/members/m1/renew",
    );
    expect(await screen.findByRole("heading", { name: /Renew membership/i })).toBeTruthy();
  });

  it("employee with neither permission cannot open enroll or renew", () => {
    renderOp("enroll", ["members.view"], "/members/m1/enroll");
    expect(screen.queryByRole("heading", { name: /Enroll member/i })).toBeNull();
    expect(screen.getByText(/You do not have access/i)).toBeTruthy();
    cleanup();
    renderOp("renew", ["members.view"], "/members/m1/renew");
    expect(screen.queryByRole("heading", { name: /Renew membership/i })).toBeNull();
    expect(screen.getByText(/You do not have access/i)).toBeTruthy();
  });

  it("direct URL cannot bypass operation-specific permission", () => {
    renderOp("enroll", ["memberships.renew"], "/members/m1/enroll");
    expect(screen.queryByRole("heading", { name: /Enroll member/i })).toBeNull();
    expect(screen.getByText(/You do not have access/i)).toBeTruthy();
    cleanup();
    renderOp("renew", ["memberships.enroll"], "/members/m1/renew");
    expect(screen.queryByRole("heading", { name: /Renew membership/i })).toBeNull();
    expect(screen.getByText(/You do not have access/i)).toBeTruthy();
  });

  it("API errors do not silently retry through the other operation", async () => {
    const user = userEvent.setup();
    renewMembership.mockRejectedValueOnce(
      new ApiClientError(403, "PERMISSION_DENIED", "Denied", []),
    );
    renderOp("renew", ["memberships.renew"], "/members/m1/renew");
    await screen.findByRole("heading", { name: /Renew membership/i });
    await user.click(screen.getByRole("button", { name: /^Renew$/i }));
    expect(await screen.findByText(/do not have permission/i)).toBeTruthy();
    expect(enrollMembership).not.toHaveBeenCalled();
    expect(renewMembership).toHaveBeenCalledTimes(1);
  });
});
