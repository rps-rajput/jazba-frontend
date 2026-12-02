import { cleanup, render, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RequireOwner } from "../auth/RequireOwner";
import { GymAuthTree, gymAuthValue, gymProfile } from "../auth/gymAuthTestUtils";
import { AttendancePage } from "./AttendancePage";

const listAttendance = vi.fn();
const fetchAttendanceMetrics = vi.fn();

vi.mock("../../services/attendanceService", () => ({
  listAttendance: (...args: unknown[]) => listAttendance(...args),
}));

vi.mock("../../services/metricsService", () => ({
  fetchAttendanceMetrics: (...args: unknown[]) => fetchAttendanceMetrics(...args),
}));

vi.mock("./ManualPunchForm", () => ({
  ManualPunchForm: () => <div>manual punch form</div>,
}));

vi.mock("./EditAttendanceDialog", () => ({
  EditAttendanceDialog: () => <div>edit dialog</div>,
}));

vi.mock("./VoidAttendanceDialog", () => ({
  VoidAttendanceDialog: () => <div>void dialog</div>,
}));

const record = {
  id: "a1",
  member_id: "m1",
  member_code: "M00001",
  full_name: "Ada",
  attendance_type: "in",
  shift: "morning",
  punched_at: "2026-01-01T04:00:00.000Z",
  source: "manual",
  voided_at: null,
};

describe("AttendancePage permission controls", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    listAttendance.mockReset();
    fetchAttendanceMetrics.mockReset();
    listAttendance.mockResolvedValue({ data: { items: [record] }, meta: {} });
    fetchAttendanceMetrics.mockResolvedValue({
      data: {
        date: "2026-01-01",
        check_ins: 1,
        check_outs: 0,
        unique_members: 1,
      },
      meta: {},
    });
  });

  it("shows manual punch only with attendance.record", async () => {
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["attendance.view"],
        })}
      >
        <AttendancePage />
      </GymAuthTree>,
    );
    await screen.findByText("M00001");
    expect(screen.queryByRole("button", { name: /record punch/i })).toBeNull();
    expect(screen.queryByText("manual punch form")).toBeNull();

    cleanup();
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["attendance.view", "attendance.record"],
        })}
      >
        <AttendancePage />
      </GymAuthTree>,
    );
    await screen.findByText("M00001");
    expect(screen.getByRole("button", { name: /record punch/i })).toBeTruthy();
    expect(screen.queryByText("manual punch form")).toBeNull();
  });

  it("shows edit only with attendance.edit and void only for owner", async () => {
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["attendance.view", "attendance.edit"],
        })}
      >
        <AttendancePage />
      </GymAuthTree>,
    );
    await screen.findByText("M00001");
    expect(screen.getByRole("button", { name: /^Edit$/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Void$/i })).toBeNull();

    cleanup();
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_OWNER"),
          permissions: [],
        })}
      >
        <AttendancePage />
      </GymAuthTree>,
    );
    await screen.findByText("M00001");
    expect(screen.getByRole("button", { name: /^Void$/i })).toBeTruthy();
  });

  it("keeps QR route owner-only", () => {
    render(
      <GymAuthTree
        initialEntries={["/attendance/qr"]}
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["attendance.view", "attendance.record", "attendance.edit"],
        })}
      >
        <Routes>
          <Route element={<RequireOwner />}>
            <Route path="/attendance/qr" element={<p>qr page</p>} />
          </Route>
        </Routes>
      </GymAuthTree>,
    );
    expect(screen.queryByText("qr page")).toBeNull();
    expect(screen.getByText(/Only the gym owner can access this page/i)).toBeTruthy();
  });
});
