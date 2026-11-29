import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlatformGym } from "../../services/platformService";
import { PlatformGymsPage } from "./PlatformGymsPage";
import { PlatformAuthTree } from "./platformTestUtils";

const fetchPlatformGyms = vi.fn();
const activatePlatformGym = vi.fn();
const suspendPlatformGym = vi.fn();
const updatePlatformGym = vi.fn();

vi.mock("../../services/platformService", () => ({
  fetchPlatformGyms: (...args: unknown[]) => fetchPlatformGyms(...args),
  activatePlatformGym: (...args: unknown[]) => activatePlatformGym(...args),
  suspendPlatformGym: (...args: unknown[]) => suspendPlatformGym(...args),
  updatePlatformGym: (...args: unknown[]) => updatePlatformGym(...args),
}));

const gym = (overrides: Partial<PlatformGym> = {}): PlatformGym => ({
  id: "gym-1",
  name: "Alpha Search Gym",
  status: "active",
  phone: "111",
  email: "alpha@example.test",
  city: "Pune",
  state: "MH",
  timezone: "Asia/Kolkata",
  currency_code: "INR",
  created_at: null,
  live_active_members: 4,
  as_of_date: "2026-11-28",
  owner: {
    id: "o1",
    full_name: "Ada Owner",
    email: "ada@example.test",
    phone: null,
  },
  modules: [],
  ...overrides,
});

function renderGyms(path = "/platform/gyms") {
  return render(
    <PlatformAuthTree initialEntries={[path]}>
      <Routes>
        <Route path="/platform/gyms" element={<PlatformGymsPage />} />
        <Route path="/platform/gyms/:gymId" element={<p>detail</p>} />
      </Routes>
    </PlatformAuthTree>,
  );
}

describe("PlatformGymsPage", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchPlatformGyms.mockReset();
    activatePlatformGym.mockReset();
    suspendPlatformGym.mockReset();
    updatePlatformGym.mockReset();
    fetchPlatformGyms.mockResolvedValue({
      data: { items: [gym()] },
      meta: { page: 1, page_size: 20, total: 1, total_pages: 1 },
    });
  });

  it("renders gyms with operational status and live counts", async () => {
    renderGyms();
    expect(await screen.findByText("Alpha Search Gym")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText(/Ada Owner/)).toBeInTheDocument();
    expect(screen.queryByText(/^Trial$/i)).toBeNull();
  });

  it("shows an empty state", async () => {
    fetchPlatformGyms.mockResolvedValue({
      data: { items: [] },
      meta: { page: 1, page_size: 20, total: 0, total_pages: 0 },
    });
    renderGyms();
    expect(await screen.findByText("No gyms found.")).toBeInTheDocument();
  });

  it("searches and paginates", async () => {
    const user = userEvent.setup();
    fetchPlatformGyms.mockResolvedValue({
      data: { items: [gym()] },
      meta: { page: 1, page_size: 20, total: 40, total_pages: 2 },
    });
    renderGyms();
    await screen.findByText("Alpha Search Gym");
    await user.clear(screen.getByLabelText(/search/i));
    await user.type(screen.getByLabelText(/search/i), "Alpha Search");
    await user.click(screen.getByRole("button", { name: /^search$/i }));
    await waitFor(() => {
      expect(fetchPlatformGyms).toHaveBeenCalledWith(
        expect.objectContaining({ q: "Alpha Search", page: 1 }),
        expect.anything(),
      );
    });
    await user.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() => {
      expect(fetchPlatformGyms).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2 }),
        expect.anything(),
      );
    });
  });

  it("requires a reason before suspend", async () => {
    const user = userEvent.setup();
    suspendPlatformGym.mockResolvedValue({
      data: gym({ status: "suspended" }),
      meta: {},
    });
    renderGyms();
    await screen.findByText("Alpha Search Gym");
    await user.click(screen.getByRole("button", { name: /suspend/i }));
    await user.click(screen.getByRole("button", { name: /confirm suspend/i }));
    expect(await screen.findByText(/non-empty reason/i)).toBeInTheDocument();
    expect(suspendPlatformGym).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/^reason$/i), "Non-payment ops hold");
    await user.click(screen.getByRole("button", { name: /confirm suspend/i }));
    await waitFor(() => {
      expect(suspendPlatformGym).toHaveBeenCalledWith("gym-1", "Non-payment ops hold");
    });
  });

  it("opens edit form and updates gym details", async () => {
    const user = userEvent.setup();
    updatePlatformGym.mockResolvedValue({
      data: {
        ...gym({ name: "Renamed Gym", email: "fixed@example.test" }),
        invite_email_sent: true,
      },
      meta: {},
    });
    renderGyms();
    await screen.findByText("Alpha Search Gym");
    await user.click(screen.getByRole("button", { name: /^edit$/i }));
    expect(await screen.findByRole("heading", { name: /edit gym details/i })).toBeInTheDocument();
    await user.clear(screen.getByLabelText(/^gym name$/i));
    await user.type(screen.getByLabelText(/^gym name$/i), "Renamed Gym");
    await user.type(screen.getByLabelText(/^reason$/i), "Name typo");
    await user.click(screen.getByRole("button", { name: /save changes/i }));
    await waitFor(() => {
      expect(updatePlatformGym).toHaveBeenCalledWith(
        "gym-1",
        expect.objectContaining({ name: "Renamed Gym", reason: "Name typo" }),
      );
    });
    expect(await screen.findByText("Renamed Gym")).toBeInTheDocument();
    expect(screen.getByText(/owner invite sent to the new email/i)).toBeInTheDocument();
  });
});
