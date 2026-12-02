import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthContext, type AuthContextValue } from "../features/auth/authContext";
import type { AuthProfile } from "../types/auth";
import { AppShell } from "./AppShell";

function profile(role: string): AuthProfile {
  return {
    user: {
      id: "u1",
      auth_user_id: "a1",
      email: "u@example.com",
      full_name: "U",
      phone: null,
      status: "active",
      is_platform_admin: false,
    },
    memberships: [],
    current_gym: {
      id: "g1",
      name: "Gym",
      status: "active",
      timezone: "Asia/Kolkata",
      currency_code: "INR",
      role,
      branch_id: "b1",
      membership_id: "m1",
    },
    onboarding_required: false,
    is_platform_admin: false,
  };
}

function ctx(
  role: string,
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  return {
    status: "ready",
    session: null,
    profile: profile(role),
    error: null,
    accessToken: "t",
    onboardingRequired: false,
    passwordRecovery: false,
    inviteAccept: false,
    isConfigured: true,
    isPlatformAdmin: false,
    modules: {},
    permissions: [],
    signIn: vi.fn(),
    signUp: vi.fn(),
    resetPassword: vi.fn(),
    updatePassword: vi.fn(),
    clearPasswordRecovery: vi.fn(),
    clearInviteAccept: vi.fn(),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
    ...overrides,
  } as AuthContextValue;
}

function renderShell(value: AuthContextValue) {
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter>
        <AppShell />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("AppShell navigation", () => {
  afterEach(() => cleanup());

  it("shows all Phase 3B links, Billing, and Staff to an owner", () => {
    renderShell(ctx("GYM_OWNER"));
    for (const name of ["Expenses", "Refunds", "Products", "Reports", "Billing", "Staff"]) {
      expect(screen.getByRole("link", { name })).toBeTruthy();
    }
  });

  it("hides Phase 3B links, Billing, and Staff from an employee without grants", () => {
    renderShell(ctx("GYM_EMPLOYEE"));
    for (const name of ["Expenses", "Refunds", "Products", "Reports", "Billing", "Staff"]) {
      expect(screen.queryByRole("link", { name })).toBeNull();
    }
  });

  it("shows only granted links to an employee", () => {
    renderShell(ctx("GYM_EMPLOYEE", { permissions: ["expenses.view", "reports.cash_flow.view"] }));
    expect(screen.getByRole("link", { name: "Expenses" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Reports" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Products" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Billing" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Staff" })).toBeNull();
  });

  it("shows Platform section links in the sidebar for a platform admin", () => {
    const platformProfile = profile("GYM_OWNER");
    renderShell(
      ctx("GYM_OWNER", {
        isPlatformAdmin: true,
        profile: {
          ...platformProfile,
          current_gym: null,
          is_platform_admin: true,
          user: { ...platformProfile.user, is_platform_admin: true },
        },
      }),
    );
    expect(screen.getByText("JAZBA")).toBeTruthy();
    expect(screen.getByText("by Ruviq")).toBeTruthy();
    expect(screen.queryByText("Platform", { selector: ".app-shell__header-gym" })).toBeNull();
    const platformNav = screen.getByRole("navigation", { name: "Platform" });
    expect(platformNav).toBeTruthy();
    expect(platformNav.querySelector('a[href="/platform"]')).toBeTruthy();
    expect(platformNav.querySelector('a[href="/platform/gyms"]')).toBeTruthy();
    expect(platformNav.querySelector('a[href="/platform/plans"]')).toBeTruthy();
    expect(platformNav.querySelector('a[href="/platform/billing"]')).toBeTruthy();
    expect(platformNav.querySelector('a[href="/platform/modules"]')).toBeTruthy();
    expect(platformNav.querySelector('a[href="/platform/support"]')).toBeTruthy();
  });

  it("hides module links for an owner when the module is disabled, and re-enables on toggle", () => {
    const { rerender } = renderShell(ctx("GYM_OWNER", { modules: { expenses: false } }));
    expect(screen.queryByRole("link", { name: "Expenses" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Refunds" })).toBeNull();
    // Re-render with the module enabled must show the link again.
    rerender(
      <AuthContext.Provider value={ctx("GYM_OWNER", { modules: { expenses: true } })}>
        <MemoryRouter>
          <AppShell />
        </MemoryRouter>
      </AuthContext.Provider>,
    );
    expect(screen.getByRole("link", { name: "Expenses" })).toBeTruthy();
  });

  it("hides core_ops nav when the module is disabled", () => {
    renderShell(ctx("GYM_OWNER", { modules: { core_ops: false } }));
    for (const name of ["Members", "Attendance", "Plans", "Payments"]) {
      expect(screen.queryByRole("link", { name })).toBeNull();
    }
    expect(screen.getByRole("link", { name: "Billing" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Staff" })).toBeTruthy();
  });

  it("hides core_ops nav from employees without view grants", () => {
    renderShell(ctx("GYM_EMPLOYEE", { permissions: [] }));
    for (const name of ["Members", "Attendance", "Plans", "Payments"]) {
      expect(screen.queryByRole("link", { name })).toBeNull();
    }
  });

  it("shows only granted core_ops nav to employees", () => {
    renderShell(
      ctx("GYM_EMPLOYEE", {
        permissions: ["members.view", "payments.view"],
      }),
    );
    expect(screen.getByRole("link", { name: "Members" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Payments" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Attendance" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Plans" })).toBeNull();
  });
});
