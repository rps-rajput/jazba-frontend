import { Navigate } from "react-router-dom";

/** Deep link `/members/new` opens the create modal on the members list. */
export function MemberCreatePage() {
  return <Navigate to="/members?create=1" replace />;
}
