import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PlatformDashboardPage } from "./PlatformDashboardPage";
import { PlatformAuthTree } from "./platformTestUtils";

const fetchPlatformMetrics = vi.fn();

vi.mock("../../services/platformService", () => ({
  fetchPlatformMetrics: (...args: unknown[]) => fetchPlatformMetrics(...args),
  createPlatformGym: vi.fn(),
}));

const metrics = {
  total_gyms: 3,
  active_gyms: 2,
  suspended_gyms: 1,
  aggregate_live_active_members: 12,
  gym_wise: [
    {
      gym_id: "g1",
      name: "Alpha Gym",
      status: "active",
      live_active_members: 12,
      as_of_date: "2026-11-28",
    },
  ],
  signups_by_day: [],
  subscription_metrics: {
    status: "unavailable",
    reason: "subscription_billing_not_implemented",
  },
};

describe("PlatformDashboardPage", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchPlatformMetrics.mockReset();
  });

  it("renders loading then operational metrics without MRR or churn", async () => {
    fetchPlatformMetrics.mockResolvedValue({ data: metrics, meta: {} });
    render(
      <PlatformAuthTree>
        <PlatformDashboardPage />
      </PlatformAuthTree>,
    );
    expect(screen.getByText(/Loading metrics/i)).toBeInTheDocument();
    expect(await screen.findByText("Total gyms")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Operationally active")).toBeInTheDocument();
    expect(screen.getAllByText("Live active members").length).toBeGreaterThan(0);
    expect(screen.getAllByText("12").length).toBeGreaterThan(0);
    expect(screen.getByText("Alpha Gym")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add gym/i })).toBeInTheDocument();
    expect(screen.queryByText(/MRR/i)).toBeNull();
    expect(screen.queryByText(/churn/i)).toBeNull();
  });

  it("renders an error state", async () => {
    fetchPlatformMetrics.mockRejectedValue(new Error("metrics down"));
    render(
      <PlatformAuthTree>
        <PlatformDashboardPage />
      </PlatformAuthTree>,
    );
    expect(await screen.findByText("metrics down")).toBeInTheDocument();
  });

  it("renders empty gym-wise table copy when metrics are missing after success", async () => {
    fetchPlatformMetrics.mockResolvedValue({
      data: { ...metrics, total_gyms: 0, gym_wise: [] },
      meta: {},
    });
    render(
      <PlatformAuthTree>
        <PlatformDashboardPage />
      </PlatformAuthTree>,
    );
    await waitFor(() => {
      expect(screen.getByText("Total gyms")).toBeInTheDocument();
    });
    expect(screen.queryByRole("table")).toBeNull();
  });
});
