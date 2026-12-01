import { useAuth } from "./useAuth";
import { moduleKeyForPermission } from "./permissionModules";

/** Client-side gate helper. Backend remains authoritative. */
export function usePermission(permissionKey: string): boolean {
  const { profile, permissions, modules } = useAuth();
  if (!profile?.current_gym) return false;
  // Unknown / placeholder keys fail closed (used by RequirePermission OR slots).
  if (!permissionKey || permissionKey.startsWith("__")) return false;

  const mapped = moduleKeyForPermission(permissionKey);
  if (mapped && modules[mapped] === false) return false;

  if (profile.current_gym.role === "GYM_OWNER") {
    // Owner is all-permitted within enabled modules; missing module row ⇒ enabled.
    return true;
  }
  // Employees: stored grants only (plus backend-expanded implications already in the list).
  return permissions.includes(permissionKey);
}

export function useModuleEnabled(moduleKey: string): boolean {
  const { modules } = useAuth();
  if (!moduleKey || moduleKey.startsWith("__")) return true;
  return modules[moduleKey] !== false;
}

/** True when any of the listed permissions is granted. */
export function useAnyPermission(permissionKeys: string[]): boolean {
  const { profile, permissions, modules } = useAuth();
  if (!profile?.current_gym) return false;
  return permissionKeys.some((permissionKey) => {
    if (!permissionKey || permissionKey.startsWith("__")) return false;
    const mapped = moduleKeyForPermission(permissionKey);
    if (mapped && modules[mapped] === false) return false;
    if (profile.current_gym?.role === "GYM_OWNER") return true;
    return permissions.includes(permissionKey);
  });
}
