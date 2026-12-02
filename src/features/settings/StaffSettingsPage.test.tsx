import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthContext, type AuthContextValue } from "../auth/authContext";
import { CORE_OPS_BASELINE_PERMISSION_KEYS } from "../auth/coreOpsBaseline";
import type { AuthProfile } from "../../types/auth";
import { StaffSettingsPage } from "./StaffSettingsPage";

const inviteStaff = vi.fn();
const fetchStaff = vi.fn();
const fetchPermissionsCatalogue = vi.fn();

vi.mock("../../services/staffService", () => ({
  inviteStaff: (...args: unknown[]) => inviteStaff(...args),
  fetchStaff: (...args: unknown[]) => fetchStaff(...args),
  fetchPermissionsCatalogue: (...args: unknown[]) =>
    fetchPermissionsCatalogue(...args),
  deactivateStaff: vi.fn(),
  reactivateStaff: vi.fn(),
  resendStaffInvite: vi.fn(),
}));

function profile(): AuthProfile {
  return {
    user: {
      id: "u1",
      auth_user_id: "a1",
      email: "owner@example.com",
      full_name: "Owner",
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
      role: "GYM_OWNER",
      branch_id: "b1",
      membership_id: "m1",
    },
    onboarding_required: false,
    is_platform_admin: false,
  };
}

function authValue(): AuthContextValue {
  return {
    status: "ready",
    session: null,
    profile: profile(),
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
  } as AuthContextValue;
}

const catalogue = {
  modules: [
    { key: "core_ops", label: "Core gym operations", enabled: true },
    { key: "expenses", label: "Expenses & refunds", enabled: true },
  ],
  permissions: [
    ...CORE_OPS_BASELINE_PERMISSION_KEYS.map((key) => ({
      key,
      module: "core_ops",
      label: key,
      implies_view: null,
      module_enabled: true,
    })),
    {
      key: "expenses.view",
      module: "expenses",
      label: "View expenses",
      implies_view: null,
      module_enabled: true,
    },
  ],
};

describe("StaffSettingsPage invite defaults (M5-2)", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("preselects the 13 core_ops baseline keys and submits the UI selection", async () => {
    const user = userEvent.setup();
    fetchStaff.mockResolvedValue({ data: [], meta: {} });
    fetchPermissionsCatalogue.mockResolvedValue({ data: catalogue, meta: {} });
    inviteStaff.mockResolvedValue({
      data: {
        id: "s1",
        user_id: "u2",
        email: "e@example.com",
        full_name: "Emp",
        role: "GYM_EMPLOYEE",
        status: "invited",
        permissions: [...CORE_OPS_BASELINE_PERMISSION_KEYS],
        invite_email_sent: true,
      },
      meta: {},
    });

    render(
      <AuthContext.Provider value={authValue()}>
        <StaffSettingsPage />
      </AuthContext.Provider>,
    );

    await user.click(screen.getByRole("button", { name: "Invite employee" }));

    await waitFor(() => {
      expect(
        screen.getByRole("checkbox", { name: "members.view" }),
      ).toBeChecked();
    });
    for (const key of CORE_OPS_BASELINE_PERMISSION_KEYS) {
      expect(screen.getByRole("checkbox", { name: key })).toBeChecked();
    }
    expect(
      screen.getByRole("checkbox", { name: "View expenses" }),
    ).not.toBeChecked();

    await user.click(screen.getByRole("checkbox", { name: "members.create" }));
    expect(
      screen.getByRole("checkbox", { name: "members.create" }),
    ).not.toBeChecked();

    await user.type(screen.getByLabelText("Email"), "e@example.com");
    await user.type(screen.getByLabelText("Full name"), "Emp");
    await user.click(screen.getByRole("button", { name: "Send invite" }));

    await waitFor(() => expect(inviteStaff).toHaveBeenCalled());
    const body = inviteStaff.mock.calls[0][1];
    expect(body.permissions).toHaveLength(12);
    expect(body.permissions).not.toContain("members.create");
    expect(body.permissions).toContain("members.view");
    expect(body.permissions).not.toContain("expenses.view");
  });

  it("allows deselecting all permissions and submits an empty list", async () => {
    const user = userEvent.setup();
    fetchStaff.mockResolvedValue({ data: [], meta: {} });
    fetchPermissionsCatalogue.mockResolvedValue({ data: catalogue, meta: {} });
    inviteStaff.mockResolvedValue({
      data: {
        id: "s2",
        user_id: "u3",
        email: "empty@example.com",
        full_name: "Empty",
        role: "GYM_EMPLOYEE",
        status: "invited",
        permissions: [],
        invite_email_sent: true,
      },
      meta: {},
    });

    render(
      <AuthContext.Provider value={authValue()}>
        <StaffSettingsPage />
      </AuthContext.Provider>,
    );

    await user.click(screen.getByRole("button", { name: "Invite employee" }));

    await waitFor(() => {
      expect(
        screen.getByRole("checkbox", { name: "members.view" }),
      ).toBeChecked();
    });

    for (const key of CORE_OPS_BASELINE_PERMISSION_KEYS) {
      await user.click(screen.getByRole("checkbox", { name: key }));
    }

    await user.type(screen.getByLabelText("Email"), "empty@example.com");
    await user.type(screen.getByLabelText("Full name"), "Empty");
    await user.click(screen.getByRole("button", { name: "Send invite" }));

    await waitFor(() => expect(inviteStaff).toHaveBeenCalled());
    expect(inviteStaff.mock.calls[0][1].permissions).toEqual([]);
  });
});
