import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ManualPunchForm } from "./ManualPunchForm";

vi.mock("../../services/memberService", () => ({
  listMembers: vi.fn(async () => ({
    data: {
      items: [
        {
          id: "member-1",
          member_code: "M00001",
          full_name: "Ada Member",
        },
      ],
    },
    meta: {},
  })),
}));

const createManualAttendance = vi.fn();

vi.mock("../../services/attendanceService", () => ({
  createManualAttendance: (...args: unknown[]) => createManualAttendance(...args),
}));

describe("ManualPunchForm", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    createManualAttendance.mockReset();
    createManualAttendance.mockResolvedValue({
      data: {
        result: "recorded",
        member_code: "M00001",
        attendance_type: "in",
        shift: "morning",
        attendance_date: "2026-11-26",
        punched_at: "2026-11-26T00:30:00.000Z",
        branch_name: "Main",
      },
      meta: {},
    });
  });

  it("requires member and type, then records a punch", async () => {
    const user = userEvent.setup();
    const onRecorded = vi.fn();
    render(<ManualPunchForm gymId="gym-1" onRecorded={onRecorded} />);

    await screen.findByRole("option", { name: /M00001/ });

    const submit = screen.getByRole("button", { name: /record punch/i });
    await user.click(submit);
    expect(createManualAttendance).not.toHaveBeenCalled();

    await user.selectOptions(screen.getByLabelText(/^member$/i), "member-1");
    await user.selectOptions(screen.getByLabelText(/attendance type/i), "in");
    await user.click(submit);

    await waitFor(() => {
      expect(createManualAttendance).toHaveBeenCalledWith(
        "gym-1",
        expect.objectContaining({
          member_id: "member-1",
          attendance_type: "in",
        }),
      );
    });
    expect(onRecorded).toHaveBeenCalled();
  });

  it("rejects punch times older than 7 days", async () => {
    const user = userEvent.setup();
    render(<ManualPunchForm gymId="gym-1" onRecorded={vi.fn()} />);
    await screen.findByRole("option", { name: /M00001/ });

    await user.selectOptions(screen.getByLabelText(/^member$/i), "member-1");
    await user.selectOptions(screen.getByLabelText(/attendance type/i), "out");

    const old = new Date();
    old.setDate(old.getDate() - 8);
    const pad = (value: number) => String(value).padStart(2, "0");
    const local = `${old.getFullYear()}-${pad(old.getMonth() + 1)}-${pad(old.getDate())}T10:00`;
    fireEvent.change(screen.getByLabelText(/punch time/i), { target: { value: local } });
    await user.click(screen.getByRole("button", { name: /record punch/i }));

    expect(await screen.findByText(/older than 7 days/i)).toBeInTheDocument();
    expect(createManualAttendance).not.toHaveBeenCalled();
  });
});
