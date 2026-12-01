import { type ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";

import { AuthContext, type AuthContextValue } from "./authContext";
import type { AuthProfile } from "../../types/auth";

export function gymProfile(
  role: "GYM_OWNER" | "GYM_EMPLOYEE" = "GYM_EMPLOYEE",
  overrides: Partial<AuthProfile> = {},
): AuthProfile {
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
    ...overrides,
  };
}

export function gymAuthValue(
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  return {
    status: "ready",
    session: null,
    profile: gymProfile("GYM_EMPLOYEE"),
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

export function GymAuthTree({
  children,
  value,
  initialEntries = ["/"],
}: {
  children: ReactNode;
  value?: AuthContextValue;
  initialEntries?: string[];
}) {
  return (
    <AuthContext.Provider value={value ?? gymAuthValue()}>
      <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
    </AuthContext.Provider>
  );
}
