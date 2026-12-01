import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { listMembers } from "../../services/memberService";
import type { Member, MembershipFilter } from "../../types/members";

import "./MembersPage.scss";

const FILTERS: Array<{ value: "" | MembershipFilter; label: string }> = [
  { value: "", label: "All" },
  { value: "active", label: "Active membership" },
  { value: "without_active_membership", label: "Without active membership" },
  { value: "expired", label: "Expired" },
  { value: "upcoming_expiration", label: "Expiring soon" },
  { value: "inactive_member", label: "Inactive members" },
];

export function MembersPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canCreate = usePermission("members.create");
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<Member[]>([]);
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [filter, setFilter] = useState<"" | MembershipFilter>(
    (searchParams.get("membership_filter") as MembershipFilter | null) ?? "",
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = (searchParams.get("membership_filter") as MembershipFilter | null) ?? "";
    setFilter(next);
  }, [searchParams]);

  useEffect(() => {
    if (!gymId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    listMembers(
      gymId,
      {
        q: q.trim() || undefined,
        membershipFilter: filter || undefined,
        page: 1,
        pageSize: 50,
      },
      controller.signal,
    )
      .then((response) => setItems(response.data.items))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(authorizationErrorMessage(err, "Unable to load members."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, q, filter]);

  function onFilterChange(next: "" | MembershipFilter) {
    setFilter(next);
    const params = new URLSearchParams(searchParams);
    if (next) params.set("membership_filter", next);
    else params.delete("membership_filter");
    setSearchParams(params, { replace: true });
  }

  if (!gymId) {
    return (
      <section className="members">
        <h2>Members</h2>
        <p className="members__empty">No gym is selected.</p>
      </section>
    );
  }

  return (
    <section className="members">
      <h2>Members</h2>
      <p className="members__intro">
        Register gym members with name and phone, then enroll them into plans from member detail.
      </p>

      <div className="members__toolbar">
        <div className="members__filters">
          <div className="members__field">
            <label htmlFor="member-q">Search</label>
            <input
              id="member-q"
              value={q}
              placeholder="Name, phone, or code"
              onChange={(event) => setQ(event.target.value)}
            />
          </div>
          <div className="members__field">
            <label htmlFor="member-filter">Filter</label>
            <select
              id="member-filter"
              value={filter}
              onChange={(event) => onFilterChange(event.target.value as "" | MembershipFilter)}
            >
              {FILTERS.map((option) => (
                <option key={option.label} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {canCreate && (
          <Link className="members__create" to="/members/new">
            New member
          </Link>
        )}
      </div>

      {error && <p className="members__error">{error}</p>}
      {loading && <p className="members__muted">Loading members…</p>}
      {!loading && items.length === 0 && <p className="members__empty">No members found.</p>}

      {!loading && items.length > 0 && (
        <table className="members__table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Phone</th>
              <th>Joined</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((member) => (
              <tr key={member.id}>
                <td>{member.member_code}</td>
                <td>{member.full_name}</td>
                <td>{member.phone}</td>
                <td>{member.joining_date}</td>
                <td>{member.is_active ? "Active" : "Inactive"}</td>
                <td>
                  <Link className="members__link" to={`/members/${member.id}`}>
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
