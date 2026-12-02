import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlatformGym } from "../../services/platformService";
import { PlatformEditGymForm } from "./PlatformEditGymForm";

const updatePlatformGym = vi.fn();

vi.mock("../../services/platformService", () => ({
  updatePlatformGym: (...args: unknown[]) => updatePlatformGym(...args),
}));

const gym = (): PlatformGym => ({
  id: "gym-1",
  name: "Wrong Name Gym",
  status: "active",
  phone: "111",
  email: "wrong@example.test",
  address_line: null,
  city: "Old City",
  state: "MH",
  pin_code: null,
  timezone: "Asia/Kolkata",
  currency_code: "INR",
  financial_year_start_month: 4,
  opening_date: "2026-01-15",
  created_at: null,
  live_active_members: 0,
  as_of_date: "2026-11-28",
  owner: {
    id: "o1",
    full_name: "Wrong Owner",
    email: "wrong-owner@example.test",
    phone: "9114999001",
  },
  modules: [],
});

describe("PlatformEditGymForm", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    updatePlatformGym.mockReset();
  });

  it("requires a note before saving", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(<PlatformEditGymForm gym={gym()} onSaved={onSaved} onCancel={vi.fn()} />);
    await user.clear(screen.getByLabelText(/gym name/i));
    await user.type(screen.getByLabelText(/gym name/i), "Correct Name");
    await user.type(screen.getByLabelText(/^note/i), "   ");
    await user.click(screen.getByRole("button", { name: /save changes/i }));
    expect(await screen.findByText(/short note is required/i)).toBeInTheDocument();
    expect(updatePlatformGym).not.toHaveBeenCalled();
  });

  it("saves gym and owner contact updates", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    updatePlatformGym.mockResolvedValue({
      data: { ...gym(), name: "Correct Name Gym", email: "correct@example.test" },
      meta: {},
    });
    render(<PlatformEditGymForm gym={gym()} onSaved={onSaved} onCancel={vi.fn()} />);
    await user.clear(screen.getByLabelText(/gym name/i));
    await user.type(screen.getByLabelText(/gym name/i), "Correct Name Gym");
    await user.clear(screen.getByLabelText(/gym email/i));
    await user.type(screen.getByLabelText(/gym email/i), "correct@example.test");
    await user.clear(screen.getByLabelText(/owner email/i));
    await user.type(screen.getByLabelText(/owner email/i), "fixed-owner@example.test");
    await user.type(screen.getByLabelText(/^note/i), "Fixed typo");
    await user.click(screen.getByRole("button", { name: /save changes/i }));
    await waitFor(() => {
      expect(updatePlatformGym).toHaveBeenCalledWith(
        "gym-1",
        expect.objectContaining({
          reason: "Fixed typo",
          name: "Correct Name Gym",
          email: "correct@example.test",
          owner_email: "fixed-owner@example.test",
          phone: "111",
          owner_full_name: "Wrong Owner",
          owner_phone: "9114999001",
          opening_date: "2026-01-15",
        }),
      );
    });
    expect(onSaved).toHaveBeenCalled();
  });
});
