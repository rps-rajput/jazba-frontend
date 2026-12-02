import { cleanup, render, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RequireOwner } from "../auth/RequireOwner";
import { RequirePermission } from "../auth/RequirePermission";
import { GymAuthTree, gymAuthValue, gymProfile } from "../auth/gymAuthTestUtils";
import { PlansPage } from "./PlansPage";

const listPlans = vi.fn();
const deactivatePlan = vi.fn();

vi.mock("../../services/planService", () => ({
  listPlans: (...args: unknown[]) => listPlans(...args),
  deactivatePlan: (...args: unknown[]) => deactivatePlan(...args),
}));

describe("PlansPage read-only employee behavior", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    listPlans.mockReset();
    deactivatePlan.mockReset();
    listPlans.mockResolvedValue({
      data: {
        items: [
          {
            id: "p1",
            name: "Monthly",
            description: null,
            duration_unit: "months",
            duration_value: 1,
            price: "999.00",
            currency_code: "INR",
            is_active: true,
          },
        ],
      },
      meta: {},
    });
  });

  it("allows employee with plans.view to see read-only list without mutation controls", async () => {
    render(
      <GymAuthTree
        initialEntries={["/plans"]}
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["plans.view"],
          modules: { core_ops: true },
        })}
      >
        <Routes>
          <Route element={<RequirePermission permission="plans.view" />}>
            <Route path="/plans" element={<PlansPage />} />
          </Route>
        </Routes>
      </GymAuthTree>,
    );
    expect(await screen.findByText("Monthly")).toBeTruthy();
    expect(screen.getByText(/INR 999.00/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /New plan/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Edit$/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Deactivate/i })).toBeNull();
  });

  it("denies employee from owner mutation routes", () => {
    render(
      <GymAuthTree
        initialEntries={["/plans/new"]}
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["plans.view"],
          modules: { core_ops: true },
        })}
      >
        <Routes>
          <Route element={<RequireOwner />}>
            <Route path="/plans/new" element={<p>plan form</p>} />
            <Route path="/plans/:planId" element={<p>plan edit</p>} />
          </Route>
        </Routes>
      </GymAuthTree>,
    );
    expect(screen.queryByText("plan form")).toBeNull();
    expect(screen.getByText(/Only the gym owner can access this page/i)).toBeTruthy();
  });

  it("shows owner mutation controls to the owner", async () => {
    render(
      <GymAuthTree
        initialEntries={["/plans"]}
        value={gymAuthValue({
          profile: gymProfile("GYM_OWNER"),
          permissions: [],
          modules: { core_ops: true },
        })}
      >
        <PlansPage />
      </GymAuthTree>,
    );
    expect(await screen.findByRole("button", { name: /New plan/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Edit$/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Deactivate/i })).toBeTruthy();
  });
});
