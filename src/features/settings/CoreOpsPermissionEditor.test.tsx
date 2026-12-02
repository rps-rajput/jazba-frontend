import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthContext, type AuthContextValue } from "../auth/authContext";
import { CORE_OPS_BASELINE_PERMISSION_KEYS } from "../auth/coreOpsBaseline";
import type { AuthProfile } from "../../types/auth";
import type { PermissionCatalogue, StaffMember } from "../../services/staffService";
import { CoreOpsPermissionEditor } from "./CoreOpsPermissionEditor";

const replaceStaffCoreOpsPermissions = vi.fn();

vi.mock("../../services/staffService", async () => {
  const actual = await vi.importActual<typeof import("../../services/staffService")>(
    "../../services/staffService",
  );
  return {
    ...actual,
    replaceStaffCoreOpsPermissions: (...args: unknown[]) =>
      replaceStaffCoreOpsPermissions(...args),
  };
});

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

function authValue(modules: Record<string, boolean> = {}): AuthContextValue {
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
    modules,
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

const catalogue: PermissionCatalogue = {
  modules: [{ key: "core_ops", label: "Core gym operations", enabled: true }],
  permissions: CORE_OPS_BASELINE_PERMISSION_KEYS.map((key) => ({
    key,
    module: "core_ops",
    label: key,
    implies_view: null,
    module_enabled: true,
  })),
};

const member: StaffMember = {
  id: "emp1",
  user_id: "u2",
  email: "emp@example.com",
  full_name: "Employee",
  role: "GYM_EMPLOYEE",
  status: "active",
  permissions: ["members.view", "members.create", "expenses.view"],
};

describe("CoreOpsPermissionEditor", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("loads persisted core_ops grants and saves only the draft core_ops selection", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    replaceStaffCoreOpsPermissions.mockResolvedValue({
      data: {
        ...member,
        permissions: ["members.view", "expenses.view", "plans.view"],
        core_ops_permissions: ["members.view", "plans.view"],
      },
      meta: {},
    });

    render(
      <AuthContext.Provider value={authValue()}>
        <CoreOpsPermissionEditor
          gymId="g1"
          member={member}
          catalogue={catalogue}
          onSaved={onSaved}
          onError={vi.fn()}
          onMessage={vi.fn()}
        />
      </AuthContext.Provider>,
    );

    await user.click(
      screen.getByRole("button", { name: /Edit core ops permissions/i }),
    );
    expect(screen.getByRole("checkbox", { name: "members.view" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "members.create" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "plans.view" })).not.toBeChecked();
    expect(screen.queryByRole("checkbox", { name: "expenses.view" })).toBeNull();

    await user.click(screen.getByRole("checkbox", { name: "members.create" }));
    await user.click(screen.getByRole("checkbox", { name: "plans.view" }));
    await user.click(screen.getByRole("button", { name: "Save core ops" }));

    await waitFor(() => expect(replaceStaffCoreOpsPermissions).toHaveBeenCalled());
    expect(replaceStaffCoreOpsPermissions).toHaveBeenCalledWith("g1", "emp1", [
      "members.view",
      "plans.view",
    ]);
    expect(onSaved).toHaveBeenCalled();
    const body = replaceStaffCoreOpsPermissions.mock.calls[0][2] as string[];
    expect(body).not.toContain("expenses.view");
  });

  it("allows empty selection and keeps draft on failure", async () => {
    const user = userEvent.setup();
    const onError = vi.fn();
    const onSaved = vi.fn();
    replaceStaffCoreOpsPermissions.mockRejectedValueOnce(new Error("boom"));

    render(
      <AuthContext.Provider value={authValue()}>
        <CoreOpsPermissionEditor
          gymId="g1"
          member={member}
          catalogue={catalogue}
          onSaved={onSaved}
          onError={onError}
          onMessage={vi.fn()}
        />
      </AuthContext.Provider>,
    );

    await user.click(
      screen.getByRole("button", { name: /Edit core ops permissions/i }),
    );
    await user.click(screen.getByRole("checkbox", { name: "members.view" }));
    await user.click(screen.getByRole("checkbox", { name: "members.create" }));
    await user.click(screen.getByRole("button", { name: "Save core ops" }));

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onSaved).not.toHaveBeenCalled();
    expect(replaceStaffCoreOpsPermissions.mock.calls[0][2]).toEqual([]);
    expect(screen.getByRole("checkbox", { name: "members.view" })).not.toBeChecked();
  });

  it("communicates disabled core_ops module state", async () => {
    const user = userEvent.setup();
    render(
      <AuthContext.Provider value={authValue({ core_ops: false })}>
        <CoreOpsPermissionEditor
          gymId="g1"
          member={member}
          catalogue={{
            ...catalogue,
            modules: [{ key: "core_ops", label: "Core gym operations", enabled: false }],
          }}
          onSaved={vi.fn()}
          onError={vi.fn()}
          onMessage={vi.fn()}
        />
      </AuthContext.Provider>,
    );
    await user.click(
      screen.getByRole("button", { name: /Edit core ops permissions/i }),
    );
    expect(
      screen.getByText(/Core gym operations module is disabled/i),
    ).toBeTruthy();
  });

  it("renders all 13 core_ops controls and blocks duplicate submit", async () => {
    const user = userEvent.setup();
    let resolveSave: (value: unknown) => void = () => undefined;
    replaceStaffCoreOpsPermissions.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );

    render(
      <AuthContext.Provider value={authValue()}>
        <CoreOpsPermissionEditor
          gymId="g1"
          member={member}
          catalogue={catalogue}
          onSaved={vi.fn()}
          onError={vi.fn()}
          onMessage={vi.fn()}
        />
      </AuthContext.Provider>,
    );

    await user.click(
      screen.getByRole("button", { name: /Edit core ops permissions/i }),
    );
    for (const key of CORE_OPS_BASELINE_PERMISSION_KEYS) {
      expect(screen.getByRole("checkbox", { name: key })).toBeTruthy();
    }

    await user.click(screen.getByRole("button", { name: "Save core ops" }));
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Saving…" }));
    expect(replaceStaffCoreOpsPermissions).toHaveBeenCalledTimes(1);

    resolveSave({
      data: {
        ...member,
        permissions: ["members.view", "members.create", "expenses.view"],
        core_ops_permissions: ["members.view", "members.create"],
      },
      meta: {},
    });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save core ops" })).toBeEnabled(),
    );
  });
});
