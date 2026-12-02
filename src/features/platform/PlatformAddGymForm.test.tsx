import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PlatformAddGymForm } from "./PlatformAddGymForm";

const createPlatformGym = vi.fn();

vi.mock("../../services/platformService", () => ({
  createPlatformGym: (...args: unknown[]) => createPlatformGym(...args),
}));

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/gym name/i), "Pilot Gym");
  await user.type(screen.getByLabelText(/gym phone/i), "9114000002");
  await user.type(screen.getByLabelText(/owner email/i), "owner@example.test");
  await user.type(screen.getByLabelText(/owner full name/i), "Pilot Owner");
  await user.type(screen.getByLabelText(/owner phone/i), "9114000001");
  await user.type(screen.getByLabelText(/opening date/i), "2026-01-15");
}

describe("PlatformAddGymForm", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    createPlatformGym.mockReset();
  });

  it("requires a note and creates a gym with required owner/gym details", async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    createPlatformGym.mockResolvedValue({
      data: {
        id: "g1",
        name: "Pilot Gym",
        invite_email_sent: true,
      },
      meta: {},
    });

    render(<PlatformAddGymForm onCreated={onCreated} />);

    await fillRequiredFields(user);
    await user.type(screen.getByLabelText(/^note/i), "   ");
    await user.click(screen.getByRole("button", { name: /create gym/i }));
    expect(await screen.findByText(/short note is required/i)).toBeInTheDocument();
    expect(createPlatformGym).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/^note/i));
    await user.type(screen.getByLabelText(/^note/i), "Onboard pilot");
    await user.click(screen.getByRole("button", { name: /create gym/i }));

    await waitFor(() => {
      expect(createPlatformGym).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Pilot Gym",
          phone: "9114000002",
          owner_email: "owner@example.test",
          owner_full_name: "Pilot Owner",
          owner_phone: "9114000001",
          opening_date: "2026-01-15",
          reason: "Onboard pilot",
          timezone: "Asia/Kolkata",
          currency_code: "INR",
        }),
      );
    });
    expect(onCreated).toHaveBeenCalled();
    expect(await screen.findByText(/Pilot Gym created/i)).toBeInTheDocument();
  });
});
