/** Approved P4-M5-2 core_ops invitation / seed baseline (13 keys). */
export const CORE_OPS_BASELINE_PERMISSION_KEYS = [
  "members.view",
  "members.create",
  "members.manage",
  "memberships.view",
  "memberships.enroll",
  "memberships.renew",
  "memberships.manage",
  "plans.view",
  "payments.view",
  "payments.record",
  "attendance.view",
  "attendance.record",
  "attendance.edit",
] as const;

export type CoreOpsBaselineKey = (typeof CORE_OPS_BASELINE_PERMISSION_KEYS)[number];

/** Baseline keys that are present and module-enabled in a catalogue payload. */
export function defaultInvitePermissionSelection(
  cataloguePermissions: Array<{ key: string; module_enabled: boolean }>,
): string[] {
  const enabled = new Set(
    cataloguePermissions.filter((p) => p.module_enabled).map((p) => p.key),
  );
  return CORE_OPS_BASELINE_PERMISSION_KEYS.filter((key) => enabled.has(key));
}
