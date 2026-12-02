import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GymAuthTree, gymAuthValue, gymProfile } from "../auth/gymAuthTestUtils";
import { ApiClientError } from "../../services/apiClient";
import { DashboardPage } from "./DashboardPage";

const fetchMemberMetrics = vi.fn();
const fetchPaymentMetrics = vi.fn();
const fetchAttendanceMetrics = vi.fn();

vi.mock("../../services/metricsService", () => ({
  fetchMemberMetrics: (...args: unknown[]) => fetchMemberMetrics(...args),
  fetchPaymentMetrics: (...args: unknown[]) => fetchPaymentMetrics(...args),
  fetchAttendanceMetrics: (...args: unknown[]) => fetchAttendanceMetrics(...args),
}));

const fetchCashFlowReport = vi.fn();
const fetchEarningsReport = vi.fn();
const fetchInventoryValuationReport = vi.fn();

vi.mock("../../services/reportsService", () => ({
  fetchCashFlowReport: (...args: unknown[]) => fetchCashFlowReport(...args),
  fetchEarningsReport: (...args: unknown[]) => fetchEarningsReport(...args),
  fetchInventoryValuationReport: (...args: unknown[]) =>
    fetchInventoryValuationReport(...args),
}));

const memberData = {
  as_of_date: "2026-12-01",
  expiring_within_days: 7,
  total_registered: 4,
  active_members: 2,
  members_with_expired_membership: 1,
  upcoming_expirations: 0,
  new_members_this_month: 1,
  members_without_active_membership: 1,
};

const paymentData = {
  as_of_date: "2026-12-01",
  timezone: "Asia/Kolkata",
  currency_code: "INR",
  collections_today: "100.00",
  collections_this_month: "500.00",
  outstanding_total: "50.00",
  members_with_outstanding: 1,
  due_soon_members: 2,
  due_soon_outstanding: "500.00",
  due_soon_window_days: 7,
  payments_recorded_this_month: 2,
  payments_reversed_this_month: 0,
};

const listPaymentDues = vi.fn();

vi.mock("../../services/paymentService", () => ({
  listPaymentDues: (...args: unknown[]) => listPaymentDues(...args),
}));

const attendanceData = {
  date: "2026-12-01",
  morning_in: 1,
  morning_out: 0,
  evening_in: 0,
  evening_out: 0,
  total_punches: 3,
  distinct_visitors: 2,
  visits: 2,
  currently_inside: 1,
  current_shift: "morning",
};

function renderDashboard(
  role: "GYM_OWNER" | "GYM_EMPLOYEE",
  permissions: string[],
  modules: Record<string, boolean> = {},
) {
  return render(
    <GymAuthTree
      value={gymAuthValue({
        profile: gymProfile(role),
        permissions,
        // Keep report modules off so these tests isolate gym metrics auth only.
        modules: {
          financial_reports: false,
          inventory: false,
          expenses: false,
          ...modules,
        },
      })}
    >
      <DashboardPage />
    </GymAuthTree>,
  );
}

describe("DashboardPage metrics authorization", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    window.localStorage.clear();
    fetchMemberMetrics.mockReset();
    fetchPaymentMetrics.mockReset();
    fetchAttendanceMetrics.mockReset();
    fetchCashFlowReport.mockReset();
    fetchEarningsReport.mockReset();
    fetchInventoryValuationReport.mockReset();
    listPaymentDues.mockReset();
    fetchMemberMetrics.mockResolvedValue({ data: memberData, meta: {} });
    fetchPaymentMetrics.mockResolvedValue({ data: paymentData, meta: {} });
    fetchAttendanceMetrics.mockResolvedValue({ data: attendanceData, meta: {} });
    fetchCashFlowReport.mockResolvedValue({
      data: { totals: { net_cash: "0.00" } },
      meta: {},
    });
    fetchEarningsReport.mockResolvedValue({
      data: {
        surplus_partial: false,
        totals: { estimated_operating_surplus: "0.00" },
      },
      meta: {},
    });
    fetchInventoryValuationReport.mockResolvedValue({
      data: { totals: { stock_value: "0.00" } },
      meta: {},
    });
    listPaymentDues.mockResolvedValue({
      data: {
        items: [
          {
            membership_id: "ms1",
            member_id: "m1",
            member_code: "J-1",
            full_name: "Asha Rao",
            phone: "919555000201",
            is_active: true,
            plan_name: "Monthly",
            start_date: "2026-11-25",
            end_date: "2026-12-02",
            membership_status: "active",
            amount_due: "500.00",
            amount_paid: "0.00",
            amount_outstanding: "500.00",
            payment_status: "unpaid",
          },
        ],
      },
      meta: { total: 1, due_within_days: 7, total_outstanding: "500.00" },
    });
  });

  it("owner with core_ops enabled sees all three metrics sections", async () => {
    renderDashboard("GYM_OWNER", []);
    expect(await screen.findByTestId("dashboard-member-metrics")).toBeTruthy();
    expect(screen.getByTestId("dashboard-payment-metrics")).toBeTruthy();
    expect(screen.getByTestId("dashboard-attendance-metrics")).toBeTruthy();
    expect(screen.getByTestId("dashboard-live-clock")).toBeTruthy();
    expect(fetchMemberMetrics).toHaveBeenCalled();
    expect(fetchPaymentMetrics).toHaveBeenCalled();
    expect(fetchAttendanceMetrics).toHaveBeenCalled();
  });

  it("employee with all three view permissions sees all sections", async () => {
    renderDashboard("GYM_EMPLOYEE", [
      "members.view",
      "payments.view",
      "attendance.view",
    ]);
    expect(await screen.findByTestId("dashboard-member-metrics")).toBeTruthy();
    expect(screen.getByTestId("dashboard-payment-metrics")).toBeTruthy();
    expect(screen.getByTestId("dashboard-attendance-metrics")).toBeTruthy();
  });

  it("employee with only members.view sees member metrics only", async () => {
    renderDashboard("GYM_EMPLOYEE", ["members.view"]);
    expect(await screen.findByTestId("dashboard-member-metrics")).toBeTruthy();
    expect(screen.queryByTestId("dashboard-payment-metrics")).toBeNull();
    expect(screen.queryByTestId("dashboard-attendance-metrics")).toBeNull();
    expect(fetchMemberMetrics).toHaveBeenCalled();
    expect(fetchPaymentMetrics).not.toHaveBeenCalled();
    expect(fetchAttendanceMetrics).not.toHaveBeenCalled();
  });

  it("employee with only payments.view sees payment metrics only", async () => {
    renderDashboard("GYM_EMPLOYEE", ["payments.view"]);
    expect(await screen.findByTestId("dashboard-payment-metrics")).toBeTruthy();
    expect(screen.queryByTestId("dashboard-member-metrics")).toBeNull();
    expect(screen.queryByTestId("dashboard-attendance-metrics")).toBeNull();
    expect(fetchPaymentMetrics).toHaveBeenCalled();
    expect(fetchMemberMetrics).not.toHaveBeenCalled();
    expect(fetchAttendanceMetrics).not.toHaveBeenCalled();
  });

  it("employee with only attendance.view sees attendance metrics only", async () => {
    renderDashboard("GYM_EMPLOYEE", ["attendance.view"]);
    expect(await screen.findByTestId("dashboard-attendance-metrics")).toBeTruthy();
    expect(screen.queryByTestId("dashboard-member-metrics")).toBeNull();
    expect(screen.queryByTestId("dashboard-payment-metrics")).toBeNull();
    expect(fetchAttendanceMetrics).toHaveBeenCalled();
    expect(fetchMemberMetrics).not.toHaveBeenCalled();
    expect(fetchPaymentMetrics).not.toHaveBeenCalled();
  });

  it("empty grants see none of the three sections and fetch none", async () => {
    renderDashboard("GYM_EMPLOYEE", []);
    await waitFor(() => {
      expect(screen.queryByText(/Loading metrics/i)).toBeNull();
    });
    expect(screen.queryByTestId("dashboard-member-metrics")).toBeNull();
    expect(screen.queryByTestId("dashboard-payment-metrics")).toBeNull();
    expect(screen.queryByTestId("dashboard-attendance-metrics")).toBeNull();
    expect(fetchMemberMetrics).not.toHaveBeenCalled();
    expect(fetchPaymentMetrics).not.toHaveBeenCalled();
    expect(fetchAttendanceMetrics).not.toHaveBeenCalled();
  });

  it("disabled core_ops hides all three sections", async () => {
    renderDashboard(
      "GYM_OWNER",
      [],
      { core_ops: false },
    );
    await waitFor(() => {
      expect(screen.queryByText(/Loading metrics/i)).toBeNull();
    });
    expect(screen.queryByTestId("dashboard-member-metrics")).toBeNull();
    expect(screen.queryByTestId("dashboard-payment-metrics")).toBeNull();
    expect(screen.queryByTestId("dashboard-attendance-metrics")).toBeNull();
    expect(fetchMemberMetrics).not.toHaveBeenCalled();
  });

  it("one endpoint 403 does not break other permitted sections", async () => {
    fetchPaymentMetrics.mockRejectedValue(
      new ApiClientError(403, "PERMISSION_DENIED", "Denied", []),
    );
    renderDashboard("GYM_EMPLOYEE", [
      "members.view",
      "payments.view",
      "attendance.view",
    ]);
    expect(await screen.findByTestId("dashboard-member-metrics")).toBeTruthy();
    expect(await screen.findByTestId("dashboard-attendance-metrics")).toBeTruthy();
    expect(screen.queryByTestId("dashboard-payment-metrics")).toBeNull();
    expect(screen.queryByText(/Unable to load payment metrics/i)).toBeNull();
  });

  it("clears stale member metrics when permission is lost", async () => {
    const reportModulesOff = {
      financial_reports: false,
      inventory: false,
      expenses: false,
    };
    const { rerender } = render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["members.view", "payments.view"],
          modules: reportModulesOff,
        })}
      >
        <DashboardPage />
      </GymAuthTree>,
    );
    expect(await screen.findByTestId("dashboard-member-metrics")).toBeTruthy();
    expect(screen.getByTestId("dashboard-payment-metrics")).toBeTruthy();

    rerender(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["payments.view"],
          modules: reportModulesOff,
        })}
      >
        <DashboardPage />
      </GymAuthTree>,
    );
    await waitFor(() => {
      expect(screen.queryByTestId("dashboard-member-metrics")).toBeNull();
    });
    expect(screen.getByTestId("dashboard-payment-metrics")).toBeTruthy();
  });
});

describe("DashboardPage footer link permissions", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    window.localStorage.clear();
    fetchMemberMetrics.mockReset();
    fetchPaymentMetrics.mockReset();
    fetchAttendanceMetrics.mockReset();
    fetchCashFlowReport.mockReset();
    fetchEarningsReport.mockReset();
    fetchInventoryValuationReport.mockReset();
    listPaymentDues.mockReset();
    fetchMemberMetrics.mockResolvedValue({ data: memberData, meta: {} });
    fetchPaymentMetrics.mockResolvedValue({ data: paymentData, meta: {} });
    fetchAttendanceMetrics.mockResolvedValue({ data: attendanceData, meta: {} });
    fetchCashFlowReport.mockResolvedValue({
      data: { totals: { net_cash: "0.00" } },
      meta: {},
    });
    fetchEarningsReport.mockResolvedValue({
      data: {
        surplus_partial: false,
        totals: { estimated_operating_surplus: "0.00" },
      },
      meta: {},
    });
    fetchInventoryValuationReport.mockResolvedValue({
      data: { totals: { stock_value: "0.00" } },
      meta: {},
    });
    listPaymentDues.mockResolvedValue({
      data: {
        items: [
          {
            membership_id: "ms1",
            member_id: "m1",
            member_code: "J-1",
            full_name: "Asha Rao",
            phone: "919555000201",
            is_active: true,
            plan_name: "Monthly",
            start_date: "2026-11-25",
            end_date: "2026-12-02",
            membership_status: "active",
            amount_due: "500.00",
            amount_paid: "0.00",
            amount_outstanding: "500.00",
            payment_status: "unpaid",
          },
        ],
      },
      meta: { total: 1, due_within_days: 7, total_outstanding: "500.00" },
    });
  });

  it("authorized owner sees core footer links and reports when module allows", async () => {
    renderDashboard("GYM_OWNER", [], { financial_reports: true });
    expect(await screen.findByTestId("dashboard-footer-attendance")).toBeTruthy();
    expect(screen.getByTestId("dashboard-footer-dues")).toBeTruthy();
    expect(screen.getByTestId("dashboard-footer-payment-history")).toBeTruthy();
    expect(screen.getByTestId("dashboard-footer-members")).toBeTruthy();
    expect(screen.getByTestId("dashboard-footer-plans")).toBeTruthy();
    expect(screen.getByTestId("dashboard-footer-reports")).toBeTruthy();
  });

  it("employee with only members.view sees members link and not restricted peers", async () => {
    renderDashboard("GYM_EMPLOYEE", ["members.view"]);
    expect(await screen.findByTestId("dashboard-footer-members")).toBeTruthy();
    expect(screen.queryByTestId("dashboard-footer-attendance")).toBeNull();
    expect(screen.queryByTestId("dashboard-footer-dues")).toBeNull();
    expect(screen.queryByTestId("dashboard-footer-payment-history")).toBeNull();
    expect(screen.queryByTestId("dashboard-footer-plans")).toBeNull();
    expect(screen.queryByTestId("dashboard-footer-reports")).toBeNull();
  });

  it("employee with payments.view keeps dues and history links", async () => {
    renderDashboard("GYM_EMPLOYEE", ["payments.view"]);
    expect(await screen.findByTestId("dashboard-footer-dues")).toBeTruthy();
    expect(screen.getByTestId("dashboard-footer-payment-history")).toBeTruthy();
    expect(screen.queryByTestId("dashboard-footer-members")).toBeNull();
    expect(screen.queryByTestId("dashboard-footer-attendance")).toBeNull();
  });

  it("module-disabled core_ops hides core_ops footer links", async () => {
    renderDashboard("GYM_OWNER", [], { core_ops: false, financial_reports: true });
    await waitFor(() => {
      expect(screen.queryByText(/Loading metrics/i)).toBeNull();
    });
    expect(screen.queryByTestId("dashboard-footer-attendance")).toBeNull();
    expect(screen.queryByTestId("dashboard-footer-dues")).toBeNull();
    expect(screen.queryByTestId("dashboard-footer-members")).toBeNull();
    expect(screen.queryByTestId("dashboard-footer-plans")).toBeNull();
    // Reports remains when financial_reports is enabled for an owner.
    expect(screen.getByTestId("dashboard-footer-reports")).toBeTruthy();
  });

  it("disabled financial_reports hides reports while unrelated links remain", async () => {
    renderDashboard("GYM_OWNER", [], { financial_reports: false });
    expect(await screen.findByTestId("dashboard-footer-members")).toBeTruthy();
    expect(screen.getByTestId("dashboard-footer-plans")).toBeTruthy();
    expect(screen.queryByTestId("dashboard-footer-reports")).toBeNull();
  });

  it("empty grants hide the footer link group", async () => {
    renderDashboard("GYM_EMPLOYEE", []);
    await waitFor(() => {
      expect(screen.queryByText(/Loading metrics/i)).toBeNull();
    });
    expect(screen.queryByTestId("dashboard-footer-links")).toBeNull();
  });

  it("permission loss removes restricted footer links without leaving stale ones", async () => {
    const modules = {
      financial_reports: false,
      inventory: false,
      expenses: false,
    };
    const { rerender } = render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["members.view", "plans.view"],
          modules,
        })}
      >
        <DashboardPage />
      </GymAuthTree>,
    );
    expect(await screen.findByTestId("dashboard-footer-members")).toBeTruthy();
    expect(screen.getByTestId("dashboard-footer-plans")).toBeTruthy();

    rerender(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["plans.view"],
          modules,
        })}
      >
        <DashboardPage />
      </GymAuthTree>,
    );
    await waitFor(() => {
      expect(screen.queryByTestId("dashboard-footer-members")).toBeNull();
    });
    expect(screen.getByTestId("dashboard-footer-plans")).toBeTruthy();
  });

  it("does not show footer links while auth is loading", () => {
    render(
      <GymAuthTree
        value={gymAuthValue({
          status: "loading",
          profile: gymProfile("GYM_OWNER"),
          permissions: [],
          modules: {},
        })}
      >
        <DashboardPage />
      </GymAuthTree>,
    );
    expect(screen.queryByTestId("dashboard-footer-links")).toBeNull();
  });
});

describe("DashboardPage customize layout", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    window.localStorage.clear();
    fetchMemberMetrics.mockReset();
    fetchPaymentMetrics.mockReset();
    fetchAttendanceMetrics.mockReset();
    fetchCashFlowReport.mockReset();
    fetchEarningsReport.mockReset();
    fetchInventoryValuationReport.mockReset();
    listPaymentDues.mockReset();
    fetchMemberMetrics.mockResolvedValue({ data: memberData, meta: {} });
    fetchPaymentMetrics.mockResolvedValue({ data: paymentData, meta: {} });
    fetchAttendanceMetrics.mockResolvedValue({ data: attendanceData, meta: {} });
    fetchCashFlowReport.mockResolvedValue({
      data: { totals: { net_cash: "0.00" } },
      meta: {},
    });
    fetchEarningsReport.mockResolvedValue({
      data: {
        surplus_partial: false,
        totals: { estimated_operating_surplus: "0.00" },
      },
      meta: {},
    });
    fetchInventoryValuationReport.mockResolvedValue({
      data: { totals: { stock_value: "0.00" } },
      meta: {},
    });
    listPaymentDues.mockResolvedValue({
      data: {
        items: [
          {
            membership_id: "ms1",
            member_id: "m1",
            member_code: "J-1",
            full_name: "Asha Rao",
            phone: "919555000201",
            is_active: true,
            plan_name: "Monthly",
            start_date: "2026-11-25",
            end_date: "2026-12-02",
            membership_status: "active",
            amount_due: "500.00",
            amount_paid: "0.00",
            amount_outstanding: "500.00",
            payment_status: "unpaid",
          },
        ],
      },
      meta: { total: 1, due_within_days: 7, total_outstanding: "500.00" },
    });
  });

  it("does not change the dashboard until Done is clicked", async () => {
    const user = userEvent.setup();
    renderDashboard("GYM_OWNER", []);
    expect(await screen.findByTestId("dashboard-metric-attendance.visitors_today")).toBeTruthy();

    await user.click(screen.getByTestId("dashboard-customize"));
    await user.click(screen.getByTestId("dashboard-customize-attendance.visitors_today"));
    expect(screen.getByTestId("dashboard-metric-attendance.visitors_today")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: /^done$/i }));
    expect(screen.queryByRole("dialog", { name: /customize dashboard/i })).toBeNull();
    expect(screen.queryByTestId("dashboard-metric-attendance.visitors_today")).toBeNull();
    expect(screen.getByTestId("dashboard-attendance-metrics")).toBeTruthy();
    expect(screen.getByTestId("dashboard-customize").textContent).toMatch(/1 hidden/i);

    await user.click(screen.getByTestId("dashboard-customize"));
    await user.click(screen.getByTestId("dashboard-customize-attendance.visitors_today"));
    expect(screen.queryByTestId("dashboard-metric-attendance.visitors_today")).toBeNull();

    await user.click(screen.getByRole("button", { name: /^done$/i }));
    expect(screen.getByTestId("dashboard-metric-attendance.visitors_today")).toBeTruthy();
  });

  it("discards draft changes on Cancel", async () => {
    const user = userEvent.setup();
    renderDashboard("GYM_OWNER", []);
    expect(await screen.findByTestId("dashboard-metric-attendance.visitors_today")).toBeTruthy();

    await user.click(screen.getByTestId("dashboard-customize"));
    await user.click(screen.getByTestId("dashboard-customize-attendance.visitors_today"));
    await user.click(screen.getByRole("button", { name: /^cancel$/i }));

    expect(screen.getByTestId("dashboard-metric-attendance.visitors_today")).toBeTruthy();
    expect(screen.getByTestId("dashboard-customize").textContent).not.toMatch(/hidden/i);
  });

  it("resets hidden metrics to the default layout after Done", async () => {
    const user = userEvent.setup();
    renderDashboard("GYM_OWNER", []);
    expect(await screen.findByTestId("dashboard-metric-payments.collections_today")).toBeTruthy();

    await user.click(screen.getByTestId("dashboard-customize"));
    await user.click(screen.getByTestId("dashboard-customize-payments.collections_today"));
    await user.click(screen.getByRole("button", { name: /^done$/i }));
    expect(screen.queryByTestId("dashboard-metric-payments.collections_today")).toBeNull();

    await user.click(screen.getByTestId("dashboard-customize"));
    await user.click(screen.getByRole("button", { name: /reset defaults/i }));
    expect(screen.queryByTestId("dashboard-metric-payments.collections_today")).toBeNull();

    await user.click(screen.getByRole("button", { name: /^done$/i }));
    expect(screen.getByTestId("dashboard-metric-payments.collections_today")).toBeTruthy();
  });

  it("does not offer payment widgets when the employee lacks payments.view", async () => {
    const user = userEvent.setup();
    renderDashboard("GYM_EMPLOYEE", ["members.view"]);
    expect(await screen.findByTestId("dashboard-member-metrics")).toBeTruthy();

    await user.click(screen.getByTestId("dashboard-customize"));
    expect(screen.queryByTestId("dashboard-customize-payments.collections_today")).toBeNull();
    expect(screen.queryByTestId("dashboard-customize-payments.due_soon")).toBeNull();
    expect(screen.getByTestId("dashboard-customize-members.active")).toBeTruthy();
  });
});

describe("DashboardPage fees due soon", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    window.localStorage.clear();
    fetchMemberMetrics.mockReset();
    fetchPaymentMetrics.mockReset();
    fetchAttendanceMetrics.mockReset();
    fetchCashFlowReport.mockReset();
    fetchEarningsReport.mockReset();
    fetchInventoryValuationReport.mockReset();
    listPaymentDues.mockReset();
    fetchMemberMetrics.mockResolvedValue({ data: memberData, meta: {} });
    fetchPaymentMetrics.mockResolvedValue({ data: paymentData, meta: {} });
    fetchAttendanceMetrics.mockResolvedValue({ data: attendanceData, meta: {} });
    fetchCashFlowReport.mockResolvedValue({
      data: { totals: { net_cash: "0.00" } },
      meta: {},
    });
    fetchEarningsReport.mockResolvedValue({
      data: {
        surplus_partial: false,
        totals: { estimated_operating_surplus: "0.00" },
      },
      meta: {},
    });
    fetchInventoryValuationReport.mockResolvedValue({
      data: { totals: { stock_value: "0.00" } },
      meta: {},
    });
    listPaymentDues.mockResolvedValue({
      data: {
        items: [
          {
            membership_id: "ms1",
            member_id: "m1",
            member_code: "J-1",
            full_name: "Asha Rao",
            phone: "919555000201",
            is_active: true,
            plan_name: "Monthly",
            start_date: "2026-11-25",
            end_date: "2026-12-02",
            membership_status: "active",
            amount_due: "500.00",
            amount_paid: "0.00",
            amount_outstanding: "500.00",
            payment_status: "unpaid",
          },
        ],
      },
      meta: { total: 1, due_within_days: 7, total_outstanding: "500.00" },
    });
  });

  it("opens the due-soon list and marks WhatsApp as reminded once the draft opens", async () => {
    const user = userEvent.setup();
    renderDashboard("GYM_OWNER", []);
    expect(await screen.findByTestId("dashboard-metric-payments.due_soon")).toBeTruthy();
    expect(screen.getByTestId("dashboard-metric-payments.due_soon").textContent).toMatch(/2 members/);
    expect(screen.getByTestId("dashboard-metric-payments.due_soon").textContent).toMatch(/INR 500.00/);

    await user.click(screen.getByTestId("dashboard-metric-payments.due_soon"));
    expect(await screen.findByRole("dialog", { name: /fees due in next 7 days/i })).toBeTruthy();
    expect(screen.getByText("Asha Rao")).toBeTruthy();
    expect(listPaymentDues).toHaveBeenCalledWith(
      "g1",
      expect.objectContaining({ dueWithinDays: 7 }),
      expect.anything(),
    );

    const notify = screen.getByTestId("dashboard-dues-whatsapp-ms1");
    expect(notify.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/919555000201\?text=/);
    expect(screen.queryByText(/Reminded today/i)).toBeNull();

    await user.click(notify);
    expect(await screen.findByText(/Reminded today/i)).toBeTruthy();
  });

  it("switches the due window and overdue tab", async () => {
    const user = userEvent.setup();
    renderDashboard("GYM_OWNER", []);
    await user.click(await screen.findByTestId("dashboard-metric-payments.due_soon"));
    expect(await screen.findByRole("dialog", { name: /fees due in next 7 days/i })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: /^14 days$/i }));
    expect(await screen.findByRole("dialog", { name: /fees due in next 14 days/i })).toBeTruthy();
    expect(listPaymentDues).toHaveBeenCalledWith(
      "g1",
      expect.objectContaining({ dueWithinDays: 14 }),
      expect.anything(),
    );

    await user.click(screen.getByRole("button", { name: /^overdue$/i }));
    expect(await screen.findByRole("dialog", { name: /overdue fees/i })).toBeTruthy();
    expect(listPaymentDues).toHaveBeenCalledWith(
      "g1",
      expect.objectContaining({ overdue: true }),
      expect.anything(),
    );
  });

  it("lets the owner edit the WhatsApp draft and uses it in the link", async () => {
    const user = userEvent.setup();
    renderDashboard("GYM_OWNER", []);
    await user.click(await screen.findByTestId("dashboard-metric-payments.due_soon"));
    await screen.findByRole("dialog", { name: /fees due in next 7 days/i });

    await user.click(screen.getByRole("button", { name: /edit message/i }));
    const input = screen.getByTestId("whatsapp-template-input");
    fireEvent.change(input, { target: { value: "Pay {amount} to {gym}" } });
    expect(screen.getByTestId("whatsapp-template-preview").textContent).toMatch(
      /Pay 500\.00 to Gym/,
    );

    const href = screen.getByTestId("dashboard-dues-whatsapp-ms1").getAttribute("href") ?? "";
    expect(decodeURIComponent(href)).toContain("Pay 500.00 to Gym");
  });
});


