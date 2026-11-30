import { apiRequest } from "./apiClient";

export type StaffMember = {
  id: string;
  user_id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  status: string;
  permissions: string[];
  invite_email_sent?: boolean;
  invite_email_error?: string;
};

export type PermissionCatalogue = {
  modules: Array<{ key: string; label: string; enabled: boolean }>;
  permissions: Array<{
    key: string;
    module: string;
    label: string;
    implies_view: string | null;
    module_enabled: boolean;
  }>;
};

export async function fetchStaff(gymId: string) {
  return apiRequest<StaffMember[]>(`/api/v1/gyms/${gymId}/staff`);
}

export async function inviteStaff(
  gymId: string,
  body: { email: string; full_name: string; permissions: string[] },
) {
  return apiRequest<StaffMember>(`/api/v1/gyms/${gymId}/staff`, {
    method: "POST",
    body,
  });
}

export async function replaceStaffPermissions(
  gymId: string,
  gymUserId: string,
  permissions: string[],
) {
  return apiRequest<StaffMember>(`/api/v1/gyms/${gymId}/staff/${gymUserId}/permissions`, {
    method: "PUT",
    body: { permissions },
  });
}

/** P4-M5-3: replace only core_ops grants; Phase 3B grants are preserved server-side. */
export async function replaceStaffCoreOpsPermissions(
  gymId: string,
  gymUserId: string,
  permissions: string[],
) {
  return apiRequest<StaffMember & { core_ops_permissions?: string[] }>(
    `/api/v1/gyms/${gymId}/staff/${gymUserId}/permissions/core-ops`,
    {
      method: "PUT",
      body: { permissions },
    },
  );
}

export async function deactivateStaff(gymId: string, gymUserId: string) {
  return apiRequest<StaffMember>(`/api/v1/gyms/${gymId}/staff/${gymUserId}/deactivate`, {
    method: "POST",
  });
}

export async function reactivateStaff(gymId: string, gymUserId: string) {
  return apiRequest<StaffMember>(`/api/v1/gyms/${gymId}/staff/${gymUserId}/reactivate`, {
    method: "POST",
  });
}

export async function resendStaffInvite(gymId: string, gymUserId: string) {
  return apiRequest<StaffMember>(`/api/v1/gyms/${gymId}/staff/${gymUserId}/resend-invite`, {
    method: "POST",
  });
}

export async function fetchPermissionsCatalogue(gymId: string) {
  return apiRequest<PermissionCatalogue>(`/api/v1/gyms/${gymId}/permissions/catalogue`);
}

export async function acceptInvite() {
  return apiRequest<{ activated_memberships: number }>("/api/v1/auth/accept-invite", {
    method: "POST",
  });
}
