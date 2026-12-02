import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PlatformPlansPage } from "./PlatformPlansPage";
import { PlatformAuthTree } from "./platformTestUtils";

const fetchSubscriptionPlans = vi.fn();
const fetchPricingRules = vi.fn();
const createSubscriptionPlan = vi.fn();
const createPricingRule = vi.fn();
const createGymPricingOverride = vi.fn();

vi.mock("../../services/platformService", () => ({
  fetchSubscriptionPlans: (...args: unknown[]) => fetchSubscriptionPlans(...args),
  fetchPricingRules: (...args: unknown[]) => fetchPricingRules(...args),
  createSubscriptionPlan: (...args: unknown[]) => createSubscriptionPlan(...args),
  createPricingRule: (...args: unknown[]) => createPricingRule(...args),
  createGymPricingOverride: (...args: unknown[]) => createGymPricingOverride(...args),
  updateSubscriptionPlan: vi.fn(),
  updatePricingRule: vi.fn(),
}));

const plan = {
  id: "plan-1",
  name: "Growth",
  description: null,
  is_active: true,
  employee_seat_limit: null,
  branch_limit: null,
  onboarding_fee: "2000.00",
  created_at: null,
};

describe("PlatformPlansPage", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    fetchSubscriptionPlans.mockReset();
    fetchPricingRules.mockReset();
    createSubscriptionPlan.mockReset();
    createPricingRule.mockReset();
    createGymPricingOverride.mockReset();
    fetchSubscriptionPlans.mockResolvedValue({ data: { items: [plan] }, meta: {} });
    fetchPricingRules.mockResolvedValue({ data: { items: [] }, meta: {} });
  });

  it("renders plans and opens create-plan modal", async () => {
    const user = userEvent.setup();
    render(
      <PlatformAuthTree>
        <PlatformPlansPage />
      </PlatformAuthTree>,
    );
    expect(await screen.findByRole("heading", { name: /plans & pricing/i })).toBeInTheDocument();
    expect(screen.getByText("Growth")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /edit growth/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /delete growth/i })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /^create plan$/i }));
    expect(await screen.findByRole("heading", { name: /^create plan$/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/plan name/i)).toBeInTheDocument();
  });

  it("creates a plan from the modal", async () => {
    const user = userEvent.setup();
    createSubscriptionPlan.mockResolvedValue({
      data: { ...plan, id: "plan-2", name: "Pro" },
      meta: {},
    });
    render(
      <PlatformAuthTree>
        <PlatformPlansPage />
      </PlatformAuthTree>,
    );
    await screen.findByText("Growth");
    await user.click(screen.getByRole("button", { name: /^create plan$/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(screen.getByLabelText(/plan name/i), "Pro");
    await user.click(dialog.querySelector('button[type="submit"]') as HTMLButtonElement);
    await waitFor(() => {
      expect(createSubscriptionPlan).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Pro", onboarding_fee: null }),
      );
    });
    expect(await screen.findByText(/Plan “Pro” created/i)).toBeInTheDocument();
  });
});
