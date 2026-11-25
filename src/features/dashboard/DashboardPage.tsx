import { Link } from "react-router-dom";

import { useAuth } from "../auth/useAuth";

import "./DashboardPage.scss";

export function DashboardPage() {
  const { profile } = useAuth();
  const gym = profile?.current_gym;
  const memberships = profile?.memberships ?? [];

  return (
    <section className="dashboard">
      <h2>Dashboard</h2>
      <p className="dashboard__intro">
        Welcome{profile?.user.full_name ? `, ${profile.user.full_name}` : ""}. Your gym workspace is
        ready for Phase 1 identity.
      </p>

      <dl className="dashboard__grid">
        <div>
          <dt>Gym</dt>
          <dd>{gym?.name ?? "—"}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{gym?.role ?? "—"}</dd>
        </div>
        <div>
          <dt>Timezone</dt>
          <dd>{gym?.timezone ?? "—"}</dd>
        </div>
        <div>
          <dt>Currency</dt>
          <dd>{gym?.currency_code ?? "—"}</dd>
        </div>
        <div>
          <dt>Memberships</dt>
          <dd>{memberships.length}</dd>
        </div>
        <div>
          <dt>Account</dt>
          <dd>{profile?.user.email ?? "—"}</dd>
        </div>
      </dl>

      <p className="dashboard__note">
        Membership plans are available under <Link to="/plans">Plans</Link>. Members and payments
        follow in later Phase 2 slices. Foundation health remains at <Link to="/system">/system</Link>
        .
      </p>
    </section>
  );
}
