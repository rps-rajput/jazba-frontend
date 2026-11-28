import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PlatformAddGymForm } from "./PlatformAddGymForm";

const createPlatformGym = vi.fn();

vi.mock("../../services/platformService", () => ({
  createPlatformGym: (...args: unknown[]) => createPlatformGym(...args),
}));

describe("PlatformAddGymForm", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    createPlatformGym.mockReset();
  });

  it("requires a reason and creates a gym with owner details", async () => {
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

    await user.type(screen.getByLabelText(/gym name/i), "Pilot Gym");
    await user.type(screen.getByLabelText(/owner email/i), "owner@example.test");
    await user.type(screen.getByLabelText(/^reason$/i), "   ");
    await user.click(screen.getByRole("button", { name: /create gym/i }));
    expect(await screen.findByText(/non-empty reason/i)).toBeInTheDocument();
    expect(createPlatformGym).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/^reason$/i));
    await user.type(screen.getByLabelText(/^reason$/i), "Onboard pilot");
    await user.click(screen.getByRole("button", { name: /create gym/i }));

    await waitFor(() => {
      expect(createPlatformGym).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Pilot Gym",
          owner_email: "owner@example.test",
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
