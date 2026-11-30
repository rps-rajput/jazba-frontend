import { useAuth } from "./useAuth";
import { moduleKeyForPermission } from "./permissionModules";

/** Client-side gate helper. Backend remains authoritative. */
export function usePermission(permissionKey: string): boolean {
  const { profile, permissions, modules } = useAuth();
  if (!profile) return false;
  if (profile.current_gym?.role === "GYM_OWNER") {
    // Owner is all-permitted within enabled modules; module map may be empty when defaults apply.
    const mapped = moduleKeyForPermission(permissionKey);
    if (mapped && modules[mapped] === false) return false;
    return true;
  }
  return permissions.includes(permissionKey);
}

export function useModuleEnabled(moduleKey: string): boolean {
  const { modules } = useAuth();
  return modules[moduleKey] !== false;
}
