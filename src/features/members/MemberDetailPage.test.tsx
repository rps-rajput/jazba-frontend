import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RequirePermission } from "../auth/RequirePermission";
import { GymAuthTree, gymAuthValue, gymProfile } from "../auth/gymAuthTestUtils";
import { MemberDetailPage } from "./MemberDetailPage";

const fetchMember = vi.fn();
const listMemberPayments = vi.fn();
const listMemberAttendance = vi.fn();
const activateMember = vi.fn();
const deactivateMember = vi.fn();
const recordPayment = vi.fn();
const reversePayment = vi.fn();

vi.mock("../../services/memberService", () => ({
  fetchMember: (...args: unknown[]) => fetchMember(...args),
  activateMember: (...args: unknown[]) => activateMember(...args),
  deactivateMember: (...args: unknown[]) => deactivateMember(...args),
}));

vi.mock("../../services/paymentService", () => ({
  listMemberPayments: (...args: unknown[]) => listMemberPayments(...args),
  recordPayment: (...args: unknown[]) => recordPayment(...args),
  reversePayment: (...args: unknown[]) => reversePayment(...args),
}));

vi.mock("../../services/attendanceService", () => ({
  listMemberAttendance: (...args: unknown[]) => listMemberAttendance(...args),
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
  enrolled_at: null,
  amount_outstanding: "250.00",
  payment_status: "partial",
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

function renderDetail(permissions: string[], role: "GYM_OWNER" | "GYM_EMPLOYEE" = "GYM_EMPLOYEE") {
  return render(
    <GymAuthTree
      initialEntries={["/members/m1"]}
      value={gymAuthValue({
        profile: gymProfile(role),
        permissions,
        modules: { core_ops: true },
      })}
    >
      <Routes>
        <Route element={<RequirePermission permission="members.view" />}>
          <Route path="/members/:memberId" element={<MemberDetailPage />} />
        </Route>
      </Routes>
    </GymAuthTree>,
  );
}

describe("MemberDetailPage permission controls", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchMember.mockReset();
    listMemberPayments.mockReset();
    listMemberAttendance.mockReset();
    activateMember.mockReset();
    deactivateMember.mockReset();
    recordPayment.mockReset();
    reversePayment.mockReset();
    fetchMember.mockResolvedValue({ data: member, meta: {} });
    listMemberPayments.mockResolvedValue({ data: { items: [] }, meta: {} });
    listMemberAttendance.mockResolvedValue({
      data: { items: [] },
      meta: { summary: null },
    });
  });

  it("members.view alone shows identity but not membership history or nested fetches", async () => {
    renderDetail(["members.view"]);
    expect(await screen.findByRole("heading", { name: "Ada Member" })).toBeTruthy();
    expect(screen.getByText("M00001")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /Membership history/i })).toBeNull();
    expect(screen.queryByRole("heading", { name: /Current membership/i })).toBeNull();
    expect(screen.queryByRole("heading", { name: /Payment history/i })).toBeNull();
    expect(screen.queryByRole("heading", { name: /^Attendance$/i })).toBeNull();
    expect(listMemberPayments).not.toHaveBeenCalled();
    expect(listMemberAttendance).not.toHaveBeenCalled();
  });

  it("handles backend-omitted membership fields without crashing or empty-state leak", async () => {
    const identityOnly = { ...member };
    delete (identityOnly as { current_membership?: unknown }).current_membership;
    delete (identityOnly as { membership_history?: unknown }).membership_history;
    fetchMember.mockResolvedValue({ data: identityOnly, meta: {} });
    renderDetail(["members.view"]);
    expect(await screen.findByRole("heading", { name: "Ada Member" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /Membership history/i })).toBeNull();
    expect(screen.queryByRole("heading", { name: /Current membership/i })).toBeNull();
    expect(screen.queryByText(/No membership records yet/i)).toBeNull();
    expect(screen.queryByText(/No current membership/i)).toBeNull();
  });

  it("members.view + memberships.view shows membership history", async () => {
    renderDetail(["members.view", "memberships.view"]);
    expect(await screen.findByRole("heading", { name: /Membership history/i })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /Current membership/i })).toBeTruthy();
    expect(screen.getAllByText("Monthly").length).toBeGreaterThan(0);
  });

  it("memberships.view without members.view cannot open member profile", () => {
    renderDetail(["memberships.view"]);
    expect(screen.queryByText("Ada Member")).toBeNull();
    expect(screen.getByText(/You do not have access/i)).toBeTruthy();
    expect(fetchMember).not.toHaveBeenCalled();
  });

  it("fails closed for membership history when permissions are empty", async () => {
    renderDetail([]);
    expect(await screen.findByText(/You do not have access/i)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /Membership history/i })).toBeNull();
  });

  it("payment history requires payments.view", async () => {
    renderDetail(["members.view", "memberships.view"]);
    await screen.findByRole("heading", { name: "Ada Member" });
    expect(screen.queryByRole("heading", { name: /Payment history/i })).toBeNull();
    expect(listMemberPayments).not.toHaveBeenCalled();

    cleanup();
    renderDetail(["members.view", "payments.view"]);
    expect(await screen.findByRole("heading", { name: /Payment history/i })).toBeTruthy();
    await waitFor(() => expect(listMemberPayments).toHaveBeenCalled());
  });

  it("attendance history requires attendance.view", async () => {
    renderDetail(["members.view"]);
    await screen.findByRole("heading", { name: "Ada Member" });
    expect(listMemberAttendance).not.toHaveBeenCalled();

    cleanup();
    renderDetail(["members.view", "attendance.view"]);
    expect(await screen.findByRole("heading", { name: /^Attendance$/i })).toBeTruthy();
    await waitFor(() => expect(listMemberAttendance).toHaveBeenCalled());
  });

  it("activate/deactivate requires members.manage", async () => {
    renderDetail(["members.view"]);
    await screen.findByRole("heading", { name: "Ada Member" });
    expect(screen.queryByRole("button", { name: /Deactivate member/i })).toBeNull();

    cleanup();
    renderDetail(["members.view", "members.manage"]);
    expect(await screen.findByRole("button", { name: /Deactivate member/i })).toBeTruthy();
  });

  it("live plan shows Upgrade plan (not Enroll); Renew is separate by permission", async () => {
    renderDetail(["members.view", "memberships.enroll"]);
    await screen.findByRole("heading", { name: "Ada Member" });
    expect(screen.getByRole("link", { name: /^Upgrade plan$/i })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /^Enroll$/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /^Renew$/i })).toBeNull();

    cleanup();
    renderDetail(["members.view", "memberships.renew"]);
    await screen.findByRole("heading", { name: "Ada Member" });
    expect(screen.getByRole("link", { name: /^Renew$/i })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /^Upgrade plan$/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /^Enroll$/i })).toBeNull();
  });

  it("member with no memberships sees Enroll only", async () => {
    fetchMember.mockResolvedValue({
      data: { ...member, current_membership: null, membership_history: [] },
      meta: {},
    });
    renderDetail(["members.view", "memberships.enroll", "memberships.renew"]);
    await screen.findByRole("heading", { name: "Ada Member" });
    expect(screen.getByRole("link", { name: /^Enroll$/i })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /^Renew$/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /^Upgrade plan$/i })).toBeNull();
  });

  it("record payment requires payments.record and memberships.view", async () => {
    renderDetail(["members.view", "payments.record"]);
    await screen.findByRole("heading", { name: "Ada Member" });
    expect(screen.queryByRole("button", { name: /^Record payment$/i })).toBeNull();

    cleanup();
    renderDetail(["members.view", "memberships.view", "payments.record", "payments.view"]);
    expect(await screen.findByRole("button", { name: /^Record payment$/i })).toBeTruthy();
  });

  it("reverse payment remains owner-only", async () => {
    listMemberPayments.mockResolvedValue({
      data: {
        items: [
          {
            id: "pay-1",
            receipt_number: "R-1",
            paid_at: "2026-01-02T00:00:00Z",
            amount: "100.00",
            method: "cash",
            status: "recorded",
          },
        ],
      },
      meta: {},
    });
    renderDetail(["members.view", "payments.view", "payments.record"]);
    await screen.findByText("R-1");
    expect(screen.queryByRole("button", { name: /Reverse/i })).toBeNull();

    cleanup();
    renderDetail(["members.view", "payments.view"], "GYM_OWNER");
    await screen.findByText("R-1");
    expect(screen.getByRole("button", { name: /Reverse/i })).toBeTruthy();
  });
});
