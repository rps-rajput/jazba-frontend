import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlatformGym } from "../../services/platformService";
import { RequirePlatformAdmin } from "../auth/RequirePlatformAdmin";
import { PlatformAuthTree, platformAuthValue } from "../platform/platformTestUtils";
import { PlatformModulesPage } from "./PlatformModulesPage";

const fetchPlatformGyms = vi.fn();
const updateGymModules = vi.fn();

vi.mock("../../services/platformService", () => ({
  fetchPlatformGyms: (...args: unknown[]) => fetchPlatformGyms(...args),
  updateGymModules: (...args: unknown[]) => updateGymModules(...args),
}));

const gym: PlatformGym = {
  id: "gym-1",
  name: "Alpha Gym",
  status: "active",
  phone: null,
  email: null,
  city: "Pune",
  state: null,
  timezone: "Asia/Kolkata",
  currency_code: "INR",
  created_at: null,
  live_active_members: 12,
  as_of_date: "2026-11-29",
  owner: null,
  modules: [
    { key: "inventory", label: "Inventory", enabled: false, usage_limit: null },
    { key: "expenses", label: "Expenses", enabled: false, usage_limit: null },
    { key: "core_ops", label: "Core ops", enabled: true, usage_limit: null },
    { key: "staff_accounts", label: "Staff accounts", enabled: false, usage_limit: null },
    { key: "financial_reports", label: "Financial reports", enabled: false, usage_limit: null },
  ],
  support_access: { read_only: false, required: false },
};

function renderModules(auth = platformAuthValue()) {
  return render(
    <PlatformAuthTree value={auth} initialEntries={["/platform/modules"]}>
      <Routes>
        <Route element={<RequirePlatformAdmin />}>
          <Route path="/platform/modules" element={<PlatformModulesPage />} />
        </Route>
      </Routes>
    </PlatformAuthTree>,
  );
}

describe("PlatformModulesPage", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchPlatformGyms.mockReset();
    updateGymModules.mockReset();
    fetchPlatformGyms.mockResolvedValue({
      data: { items: [gym], page: 1, page_size: 100, total: 1 },
    });
  });

  it("rejects non-admin access", () => {
    renderModules(platformAuthValue({ isPlatformAdmin: false }));
    expect(screen.getByText(/Platform Super Admin access is required/i)).toBeTruthy();
  });

  it("lists modules in catalogue order and requires reason in confirm", async () => {
    const user = userEvent.setup();
    renderModules();
    expect(await screen.findByRole("heading", { name: /^modules$/i })).toBeTruthy();
    expect(screen.getAllByText("Alpha Gym").length).toBeGreaterThan(0);
    expect(screen.getByText(/1 \/ 5 on/i)).toBeTruthy();

    const names = Array.from(document.querySelectorAll(".platform-modules__name")).map(
      (node) => node.textContent,
    );
    expect(names).toEqual([
      "Core gym operations",
      "Expenses & refunds",
      "Inventory",
      "Financial reports",
      "Staff accounts",
    ]);

    const expensesSwitch = screen.getByRole("switch", { name: /expenses & refunds/i });
    expect(expensesSwitch).toHaveAttribute("aria-checked", "false");
    await user.click(expensesSwitch);

    expect(
      await screen.findByRole("heading", { name: /enable expenses & refunds/i }),
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /enable module/i }));
    expect(await screen.findByText(/non-empty reason/i)).toBeTruthy();
    expect(updateGymModules).not.toHaveBeenCalled();
  });

  it("enables a module after confirm with reason", async () => {
    const user = userEvent.setup();
    updateGymModules.mockResolvedValue({
      data: {
        gym_id: "gym-1",
        modules: [
          { key: "core_ops", label: "Core ops", enabled: true, usage_limit: null },
          { key: "expenses", label: "Expenses", enabled: true, usage_limit: null },
          { key: "inventory", label: "Inventory", enabled: false, usage_limit: null },
          { key: "financial_reports", label: "Financial reports", enabled: false, usage_limit: null },
          { key: "staff_accounts", label: "Staff accounts", enabled: false, usage_limit: null },
        ],
      },
    });
    renderModules();
    await screen.findByText("Expenses & refunds");
    await user.click(screen.getByRole("switch", { name: /expenses & refunds/i }));
    await user.type(
      screen.getByLabelText(/^reason/i),
      "Enable expenses for Alpha",
    );
    await user.click(screen.getByRole("button", { name: /enable module/i }));
    await waitFor(() => {
      expect(updateGymModules).toHaveBeenCalledWith("gym-1", {
        reason: "Enable expenses for Alpha",
        modules: [{ key: "expenses", enabled: true, usage_limit: null }],
      });
    });
    expect(await screen.findByText(/Expenses & refunds enabled/i)).toBeTruthy();
  });
});
