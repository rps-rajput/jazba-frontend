import { useAuth } from "./useAuth";

/** Client-side gate helper. Backend remains authoritative. */
export function usePermission(permissionKey: string): boolean {
  const { profile, permissions, modules } = useAuth();
  if (!profile) return false;
  if (profile.current_gym?.role === "GYM_OWNER") {
    // Owner is all-permitted within enabled modules; module map may be empty when defaults apply.
    const moduleKey = permissionKey.split(".")[0];
    const mapped =
      moduleKey === "refunds"
        ? "expenses"
        : moduleKey === "reports"
          ? "financial_reports"
          : moduleKey === "products" ||
              moduleKey === "purchases" ||
              moduleKey === "sales" ||
              moduleKey === "stock" ||
              moduleKey === "inventory"
            ? "inventory"
            : moduleKey === "expenses"
              ? "expenses"
              : null;
    if (mapped && modules[mapped] === false) return false;
    return true;
  }
  return permissions.includes(permissionKey);
}

export function useModuleEnabled(moduleKey: string): boolean {
  const { modules } = useAuth();
  return modules[moduleKey] !== false;
}
