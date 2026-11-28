import { cleanup, render, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PlatformLayout } from "./PlatformLayout";
import { PlatformAuthTree } from "./platformTestUtils";

const listSupportAccess = vi.fn();

vi.mock("../../services/platformService", () => ({
  listSupportAccess: (...args: unknown[]) => listSupportAccess(...args),
}));

describe("PlatformLayout", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    listSupportAccess.mockReset();
    listSupportAccess.mockResolvedValue({ data: { items: [] }, meta: {} });
  });

  it("renders platform sub-navigation", async () => {
    render(
      <PlatformAuthTree initialEntries={["/platform"]}>
        <Routes>
          <Route path="/platform" element={<PlatformLayout />}>
            <Route index element={<p>dash</p>} />
          </Route>
        </Routes>
      </PlatformAuthTree>,
    );
    expect(screen.getByRole("navigation", { name: "Platform" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Gyms" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Plans & pricing" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Modules" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Support sessions" })).toBeInTheDocument();
    expect(await screen.findByText("dash")).toBeInTheDocument();
    expect(screen.queryByText(/support session active/i)).toBeNull();
  });

  it("shows an active-session banner", async () => {
    listSupportAccess.mockResolvedValue({
      data: {
        items: [
          {
            id: "grant-1",
            gym_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
            actor_user_id: "admin-1",
            reason: "Help",
            status: "active",
            started_at: "2026-11-28T00:00:00Z",
            ends_at: null,
            ended_at: null,
            read_only: true,
          },
        ],
      },
      meta: {},
    });
    render(
      <PlatformAuthTree initialEntries={["/platform"]}>
        <Routes>
          <Route path="/platform" element={<PlatformLayout />}>
            <Route index element={<p>dash</p>} />
          </Route>
        </Routes>
      </PlatformAuthTree>,
    );
    expect(await screen.findByText(/Read-only support session active/i)).toBeInTheDocument();
    expect(screen.getByText(/does not switch you into a gym-owner account/i)).toBeInTheDocument();
  });
});
