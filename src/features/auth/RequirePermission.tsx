import { Outlet } from "react-router-dom";

import { AccessDenied } from "./AccessDenied";
import { moduleKeyForPermission } from "./permissionModules";
import { useAuth } from "./useAuth";
import { useModuleEnabled, usePermission } from "./usePermission";

type Props = {
  /** Single required permission key. */
  permission?: string;
  /** Allow access when any listed permission is granted (OR). */
  anyOf?: string[];
};

/**
 * Route guard for catalogue-controlled pages.
 * Fail-closed while auth/profile is loading or when grants/modules deny access.
 * Backend remains authoritative; this only avoids directing users into 403s.
 */
export function RequirePermission({ permission, anyOf }: Props) {
  const { status, profile } = useAuth();
  const keys = anyOf?.length ? anyOf : permission ? [permission] : [];
  const primary = keys[0] ?? "";
  const moduleKey = primary ? moduleKeyForPermission(primary) : null;
  const moduleOn = useModuleEnabled(moduleKey ?? "__none__");
  // Fixed hooks: evaluate up to a small set of known OR keys used by the router.
  const p0 = usePermission(keys[0] ?? "__missing__");
  const p1 = usePermission(keys[1] ?? "__missing__");
  const p2 = usePermission(keys[2] ?? "__missing__");
  const allowed = keys.length === 0 ? false : [p0, p1, p2].slice(0, keys.length).some(Boolean);

  if (status === "loading") {
    return (
      <div className="auth-gate">
        <p>Checking your access…</p>
      </div>
    );
  }

  if (!profile?.current_gym) {
    return (
      <AccessDenied message="Select or create a gym before using this feature." />
    );
  }

  if (moduleKey && !moduleOn) {
    return (
      <AccessDenied message="This feature is currently disabled for your gym." />
    );
  }

  if (!allowed) {
    return (
      <AccessDenied message="You do not have access to this page." />
    );
  }

  return <Outlet />;
}
