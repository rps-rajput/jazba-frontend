import { cleanup, render, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthContext, type AuthContextValue } from "./authContext";
import type { AuthProfile } from "../../types/auth";
import { RequirePermission } from "./RequirePermission";
import { MemoryRouter } from "react-router-dom";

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

function ctx(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    status: "ready",
    session: null,
    profile: profile("GYM_EMPLOYEE"),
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

function renderGuard(value: AuthContextValue, permission = "members.view") {
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={["/members"]}>
        <Routes>
          <Route element={<RequirePermission permission={permission} />}>
            <Route path="/members" element={<p>members content</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("RequirePermission", () => {
  afterEach(() => cleanup());

  it("fails closed while auth is loading", () => {
    renderGuard(ctx({ status: "loading", profile: null }));
    expect(screen.queryByText("members content")).toBeNull();
    expect(screen.getByText(/Checking your access/i)).toBeTruthy();
  });

  it("denies employee without grant", () => {
    renderGuard(ctx({ permissions: [] }));
    expect(screen.queryByText("members content")).toBeNull();
    expect(screen.getByText(/You do not have access/i)).toBeTruthy();
  });

  it("allows employee with matching grant", () => {
    renderGuard(ctx({ permissions: ["members.view"] }));
    expect(screen.getByText("members content")).toBeTruthy();
  });

  it("denies owner when core_ops is disabled", () => {
    renderGuard(
      ctx({
        profile: profile("GYM_OWNER"),
        modules: { core_ops: false },
        permissions: [],
      }),
    );
    expect(screen.queryByText("members content")).toBeNull();
    expect(screen.getByText(/currently disabled for your gym/i)).toBeTruthy();
  });

  it("allows owner when core_ops is enabled by default", () => {
    renderGuard(
      ctx({
        profile: profile("GYM_OWNER"),
        modules: {},
        permissions: [],
      }),
    );
    expect(screen.getByText("members content")).toBeTruthy();
  });
});
