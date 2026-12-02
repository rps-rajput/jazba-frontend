import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Outlet, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlatformGym, SupportAccessGrant } from "../../services/platformService";
import { PlatformGymDetailPage } from "./PlatformGymDetailPage";
import type { PlatformOutletContext } from "./PlatformLayout";
import { PlatformAuthTree } from "./platformTestUtils";

const fetchPlatformGymDetail = vi.fn();
const startSupportAccess = vi.fn();

vi.mock("../../services/platformService", () => ({
  fetchPlatformGymDetail: (...args: unknown[]) => fetchPlatformGymDetail(...args),
  startSupportAccess: (...args: unknown[]) => startSupportAccess(...args),
}));

const gym: PlatformGym = {
  id: "gym-1",
  name: "Grant Gym",
  status: "active",
  phone: "111",
  email: "grant@example.test",
  city: "Pune",
  state: "MH",
  timezone: "Asia/Kolkata",
  currency_code: "INR",
  financial_year_start_month: 4,
  opening_date: "2026-01-15",
  created_at: "2026-01-01T00:00:00Z",
  live_active_members: 2,
  as_of_date: "2026-11-28",
  owner: { id: "o1", full_name: "Ada Owner", email: "ada@example.test", phone: null },
  modules: [{ key: "core_ops", label: "Core ops", enabled: true, usage_limit: null }],
  support_access: { read_only: true, required: false, active: false },
};

const grant: SupportAccessGrant = {
  id: "grant-1",
  gym_id: "gym-1",
  actor_user_id: "admin-1",
  reason: "Investigate",
  status: "active",
  started_at: "2026-11-28T00:00:00Z",
  ends_at: null,
  ended_at: null,
  read_only: true,
};

function renderDetail(grants: SupportAccessGrant[], refreshGrants = vi.fn()) {
  const context: PlatformOutletContext = {
    grants,
    activeGrants: grants.filter((item) => item.status === "active"),
    refreshGrants,
  };
  return render(
    <PlatformAuthTree initialEntries={["/platform/gyms/gym-1"]}>
      <Routes>
        <Route element={<Outlet context={context} />}>
          <Route path="/platform/gyms/:gymId" element={<PlatformGymDetailPage />} />
        </Route>
      </Routes>
    </PlatformAuthTree>,
  );
}

describe("PlatformGymDetailPage", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchPlatformGymDetail.mockReset();
    startSupportAccess.mockReset();
  });

  it("shows gym profile details without a support grant", async () => {
    fetchPlatformGymDetail.mockResolvedValue({ data: gym, meta: {} });
    renderDetail([]);
    expect(await screen.findByText("Grant Gym")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Ada Owner · ada@example.test")).toBeInTheDocument();
    expect(screen.getByText("grant@example.test")).toBeInTheDocument();
    expect(screen.getByText("Pune, MH")).toBeInTheDocument();
    expect(screen.getByText("Core ops")).toBeInTheDocument();
    expect(screen.queryByText(/member names and phone numbers are not shown/i)).toBeNull();
    expect(screen.getByLabelText(/support reason/i)).toBeInTheDocument();
  });

  it("shows support banner when a grant is active", async () => {
    fetchPlatformGymDetail.mockResolvedValue({
      data: {
        ...gym,
        support_access: { read_only: true, required: false, active: true },
      },
      meta: {},
    });
    renderDetail([grant]);
    expect(await screen.findByText("Grant Gym")).toBeInTheDocument();
    expect(screen.getByText(/Read-only support access is active/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/support reason/i)).toBeNull();
  });

  it("starts support access from the detail view", async () => {
    const user = userEvent.setup();
    const refreshGrants = vi.fn().mockResolvedValue(undefined);
    fetchPlatformGymDetail.mockResolvedValue({ data: gym, meta: {} });
    startSupportAccess.mockResolvedValue({ data: grant, meta: {} });
    renderDetail([], refreshGrants);
    await screen.findByLabelText(/support reason/i);
    await user.type(screen.getByLabelText(/support reason/i), "Investigate login");
    await user.click(screen.getByRole("button", { name: /start read-only support access/i }));
    await waitFor(() => {
      expect(startSupportAccess).toHaveBeenCalledWith({
        gymId: "gym-1",
        reason: "Investigate login",
      });
    });
    expect(refreshGrants).toHaveBeenCalled();
  });
});
