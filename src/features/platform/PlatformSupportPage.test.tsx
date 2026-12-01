import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Outlet, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SupportAccessGrant } from "../../services/platformService";
import type { PlatformOutletContext } from "./PlatformLayout";
import { PlatformSupportPage } from "./PlatformSupportPage";
import { PlatformAuthTree } from "./platformTestUtils";

const startSupportAccess = vi.fn();
const endSupportAccess = vi.fn();

vi.mock("../../services/platformService", () => ({
  startSupportAccess: (...args: unknown[]) => startSupportAccess(...args),
  endSupportAccess: (...args: unknown[]) => endSupportAccess(...args),
}));

const activeGrant: SupportAccessGrant = {
  id: "grant-1",
  gym_id: "gym-1",
  actor_user_id: "admin-1",
  reason: "Login issue",
  status: "active",
  started_at: "2026-11-28T00:00:00Z",
  ends_at: "2026-11-28T08:00:00Z",
  ended_at: null,
  read_only: true,
};

function renderSupport(grants: SupportAccessGrant[], refreshGrants = vi.fn()) {
  const context: PlatformOutletContext = {
    grants,
    activeGrants: grants.filter((grant) => grant.status === "active"),
    refreshGrants,
  };
  return render(
    <PlatformAuthTree initialEntries={["/platform/support"]}>
      <Routes>
        <Route element={<Outlet context={context} />}>
          <Route path="/platform/support" element={<PlatformSupportPage />} />
          <Route path="/platform/gyms/:gymId" element={<p>detail</p>} />
        </Route>
      </Routes>
    </PlatformAuthTree>,
  );
}

describe("PlatformSupportPage", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    startSupportAccess.mockReset();
    endSupportAccess.mockReset();
  });

  it("requires a reason to start a session", async () => {
    const user = userEvent.setup();
    renderSupport([]);
    await user.type(screen.getByLabelText(/gym id/i), "gym-1");
    await user.type(screen.getByLabelText(/^reason$/i), "   ");
    await user.click(screen.getByRole("button", { name: /start read-only session/i }));
    expect(await screen.findByText(/non-empty reason/i)).toBeInTheDocument();
    expect(startSupportAccess).not.toHaveBeenCalled();
  });

  it("starts and ends support sessions", async () => {
    const user = userEvent.setup();
    const refreshGrants = vi.fn().mockResolvedValue(undefined);
    startSupportAccess.mockResolvedValue({ data: activeGrant, meta: {} });
    endSupportAccess.mockResolvedValue({
      data: { ...activeGrant, status: "ended" },
      meta: {},
    });
    renderSupport([activeGrant], refreshGrants);

    expect(screen.getByText("Login issue")).toBeInTheDocument();
    expect(screen.getByText(/does not create a gym_users membership/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /end session/i }));
    await waitFor(() => {
      expect(endSupportAccess).toHaveBeenCalledWith("grant-1");
    });
    expect(refreshGrants).toHaveBeenCalled();

    await user.type(screen.getByLabelText(/gym id/i), "gym-2");
    await user.type(screen.getByLabelText(/^reason$/i), "Billing question");
    await user.click(screen.getByRole("button", { name: /start read-only session/i }));
    await waitFor(() => {
      expect(startSupportAccess).toHaveBeenCalledWith({
        gymId: "gym-2",
        reason: "Billing question",
      });
    });
  });

  it("shows empty active and history states", () => {
    renderSupport([]);
    expect(screen.getByText("No active support sessions.")).toBeInTheDocument();
    expect(screen.getByText("No ended sessions yet.")).toBeInTheDocument();
  });
});
