import { cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthContext, type AuthContextValue } from "./authContext";
import type { AuthProfile } from "../../types/auth";
import { useModuleEnabled, usePermission } from "./usePermission";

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

function wrap(
  overrides: Partial<AuthContextValue> = {},
  role = "GYM_OWNER",
) {
  const value: AuthContextValue = {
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

  return ({ children }: { children: ReactNode }) => (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

describe("usePermission / useModuleEnabled (M5-1)", () => {
  afterEach(() => cleanup());

  it("owner resolves core_ops keys when module defaults apply", () => {
    const { result } = renderHook(() => usePermission("members.view"), {
      wrapper: wrap({ modules: {} }),
    });
    expect(result.current).toBe(true);
  });

  it("owner is denied core_ops keys when core_ops is disabled", () => {
    const { result } = renderHook(() => usePermission("payments.record"), {
      wrapper: wrap({ modules: { core_ops: false } }),
    });
    expect(result.current).toBe(false);
  });

  it("Phase 3B owner module gating unchanged", () => {
    const expenses = renderHook(() => usePermission("expenses.view"), {
      wrapper: wrap({ modules: { expenses: false } }),
    });
    expect(expenses.result.current).toBe(false);

    const products = renderHook(() => usePermission("products.view"), {
      wrapper: wrap({ modules: { inventory: false } }),
    });
    expect(products.result.current).toBe(false);

    const reports = renderHook(() => usePermission("reports.earnings.view"), {
      wrapper: wrap({ modules: { financial_reports: true } }),
    });
    expect(reports.result.current).toBe(true);
  });

  it("employee only sees explicitly granted permissions", () => {
    const { result } = renderHook(() => usePermission("members.view"), {
      wrapper: wrap(
        { permissions: ["expenses.view"], modules: {} },
        "GYM_EMPLOYEE",
      ),
    });
    expect(result.current).toBe(false);

    const granted = renderHook(() => usePermission("expenses.view"), {
      wrapper: wrap(
        { permissions: ["expenses.view"], modules: {} },
        "GYM_EMPLOYEE",
      ),
    });
    expect(granted.result.current).toBe(true);
  });

  it("employee with a grant is still denied when the module is disabled", () => {
    const { result } = renderHook(() => usePermission("members.view"), {
      wrapper: wrap(
        {
          permissions: ["members.view"],
          modules: { core_ops: false },
        },
        "GYM_EMPLOYEE",
      ),
    });
    expect(result.current).toBe(false);
  });

  it("fails closed when profile has no current gym", () => {
    const base = profile("GYM_EMPLOYEE");
    const { result } = renderHook(() => usePermission("members.view"), {
      wrapper: wrap({
        profile: { ...base, current_gym: null },
        permissions: ["members.view"],
      }),
    });
    expect(result.current).toBe(false);
  });


  it("useModuleEnabled treats missing core_ops as enabled", () => {
    const missing = renderHook(() => useModuleEnabled("core_ops"), {
      wrapper: wrap({ modules: {} }),
    });
    expect(missing.result.current).toBe(true);

    const off = renderHook(() => useModuleEnabled("core_ops"), {
      wrapper: wrap({ modules: { core_ops: false } }),
    });
    expect(off.result.current).toBe(false);

    const expenses = renderHook(() => useModuleEnabled("expenses"), {
      wrapper: wrap({ modules: {} }),
    });
    expect(expenses.result.current).toBe(true);
  });
});
