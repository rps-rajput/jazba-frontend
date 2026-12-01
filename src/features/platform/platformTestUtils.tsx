import { type ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";

import { AuthContext, type AuthContextValue } from "../auth/authContext";
import type { AuthProfile } from "../../types/auth";

export function platformAdminProfile(overrides: Partial<AuthProfile> = {}): AuthProfile {
  return {
    user: {
      id: "admin-1",
      auth_user_id: "auth-admin",
      email: "admin@example.test",
      full_name: "Platform Admin",
      phone: null,
      status: "active",
      is_platform_admin: true,
    },
    memberships: [],
    current_gym: null,
    onboarding_required: false,
    is_platform_admin: true,
    ...overrides,
  };
}

export function platformAuthValue(
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  const isPlatformAdmin = overrides.isPlatformAdmin ?? true;
  return {
    status: "ready",
    session: null,
    profile: platformAdminProfile({ is_platform_admin: isPlatformAdmin }),
    error: null,
    accessToken: "token",
    onboardingRequired: false,
    passwordRecovery: false,
    inviteAccept: false,
    isConfigured: true,
    isPlatformAdmin,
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
  };
}

export function PlatformAuthTree({
  children,
  value,
  initialEntries = ["/platform"],
}: {
  children: ReactNode;
  value?: AuthContextValue;
  initialEntries?: string[];
}) {
  return (
    <AuthContext.Provider value={value ?? platformAuthValue()}>
      <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
    </AuthContext.Provider>
  );
}
