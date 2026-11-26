import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AttendanceRecord } from "../../types/attendance";
import { VoidAttendanceDialog } from "./VoidAttendanceDialog";

const voidAttendance = vi.fn();

vi.mock("../../services/attendanceService", () => ({
  voidAttendance: (...args: unknown[]) => voidAttendance(...args),
}));

const record: AttendanceRecord = {
  id: "att-1",
  gym_id: "gym-1",
  branch_id: "branch-1",
  member_id: "member-1",
  membership_id: "mem-1",
  member_code: "M00001",
  full_name: "Ada Member",
  attendance_date: "2026-11-26",
  shift: "morning",
  attendance_type: "in",
  punched_at: "2026-11-26T00:30:00.000Z",
  source: "manual",
  qr_token_id: null,
  recorded_by_user_id: "user-1",
  note: null,
  voided_at: null,
  voided_by_user_id: null,
  void_reason: null,
  created_at: null,
  updated_at: null,
};

describe("VoidAttendanceDialog", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    voidAttendance.mockReset();
    voidAttendance.mockResolvedValue({ data: { ...record, voided_at: "now" }, meta: {} });
  });

  it("requires a non-empty reason before voiding", async () => {
    const user = userEvent.setup();
    const onVoided = vi.fn();
    render(
      <VoidAttendanceDialog
        gymId="gym-1"
        record={record}
        onClose={vi.fn()}
        onVoided={onVoided}
      />,
    );

    // Spaces satisfy HTML required but fail app trim validation.
    await user.type(screen.getByLabelText(/reason/i), "   ");
    await user.click(screen.getByRole("button", { name: /void record/i }));
    expect(await screen.findByText(/non-empty reason/i)).toBeInTheDocument();
    expect(voidAttendance).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/reason/i));
    await user.type(screen.getByLabelText(/reason/i), "wrong member");
    await user.click(screen.getByRole("button", { name: /void record/i }));

    await waitFor(() => {
      expect(voidAttendance).toHaveBeenCalledWith("gym-1", "att-1", {
        reason: "wrong member",
      });
    });
    expect(onVoided).toHaveBeenCalled();
  });
});
