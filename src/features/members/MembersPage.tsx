import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { WhatsAppNotifyButton } from "../../components/WhatsAppNotifyButton";
import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { useIsPhone } from "../../lib/useIsPhone";
import { dueWhatsappVars } from "../../lib/whatsapp";
import { listMembers } from "../../services/memberService";
import type { Member, MembershipFilter } from "../../types/members";
import { MemberCreateForm } from "./MemberCreateForm";
import { MemberEditForm } from "./MemberEditForm";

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
  const gymName = profile?.current_gym?.name ?? "your gym";
  const currency = profile?.current_gym?.currency_code ?? "INR";
  const canCreate = usePermission("members.create");
  const canManage = usePermission("members.manage");
  const isPhone = useIsPhone();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<Member[]>([]);
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [filter, setFilter] = useState<"" | MembershipFilter>(
    (searchParams.get("membership_filter") as MembershipFilter | null) ?? "",
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(searchParams.get("create") === "1");
  const [editing, setEditing] = useState<Member | null>(null);

  useEffect(() => {
    const next = (searchParams.get("membership_filter") as MembershipFilter | null) ?? "";
    setFilter(next);
  }, [searchParams]);

  useEffect(() => {
    if (searchParams.get("create") === "1" && canCreate) {
      setShowCreate(true);
    }
  }, [searchParams, canCreate]);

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

  function closeCreateModal() {
    setShowCreate(false);
    if (searchParams.get("create") === "1") {
      const params = new URLSearchParams(searchParams);
      params.delete("create");
      setSearchParams(params, { replace: true });
    }
  }

  if (!gymId) {
    return (
      <section className="members">
        <h2 className="members__page-title">Members</h2>
        <p className="members__empty">No gym is selected.</p>
      </section>
    );
  }

  return (
    <section className="members">
      <div className="members__toolbar">
        <div>
          <h2 className="members__page-title">Members</h2>
          <p className="members__intro">
            Register gym members with name and phone, then enroll them into plans from member detail.
          </p>
        </div>
        {canCreate && (
          <button
            className="button button--block-sm"
            type="button"
            onClick={() => setShowCreate(true)}
          >
            New member
          </button>
        )}
      </div>

      <form
        className="members__toolbar"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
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
      </form>

      {showCreate && canCreate && (
        <Modal title="New member" size="md" onClose={closeCreateModal}>
          <MemberCreateForm
            gymId={gymId}
            onCancel={closeCreateModal}
            onCreated={(member, warning) => {
              closeCreateModal();
              navigate(`/members/${member.id}`, {
                state: { duplicatePhoneWarning: warning },
              });
            }}
          />
        </Modal>
      )}

      {editing && canManage && (
        <Modal title={`Edit ${editing.member_code}`} size="md" onClose={() => setEditing(null)}>
          <MemberEditForm
            gymId={gymId}
            member={editing}
            onCancel={() => setEditing(null)}
            onSaved={(updated) => {
              setItems((prev) =>
                prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)),
              );
              setEditing(null);
            }}
          />
        </Modal>
      )}

      {error && <p className="members__error">{error}</p>}
      {loading && <p className="members__muted">Loading members…</p>}
      {!loading && items.length === 0 && <p className="members__empty">No members found.</p>}

      {!loading && items.length > 0 && (
        <>
        {isPhone && (
        <ul className="jazba-cards members__cards">
          {items.map((member) => (
            <li key={member.id} className="jazba-card">
              <div className="jazba-card__title">
                <Link className="members__link" to={`/members/${member.id}`}>
                  {member.full_name}
                </Link>
                <span
                  className={
                    member.is_active
                      ? "members__status members__status--active"
                      : "members__status members__status--inactive"
                  }
                >
                  {member.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="jazba-card__meta">
                {member.member_code} · {member.phone}
              </div>
              <dl>
                <div className="jazba-card__row">
                  <dt>Joined</dt>
                  <dd>{member.joining_date}</dd>
                </div>
              </dl>
              <div className="jazba-card__actions">
                <WhatsAppNotifyButton
                  phone={member.phone}
                  reminderId={member.current_membership?.id ?? `member:${member.id}`}
                  vars={dueWhatsappVars({
                    fullName: member.full_name,
                    gymName,
                    currency,
                    amount: member.current_membership?.amount_outstanding,
                    planName: member.current_membership?.plan_name,
                    endDate: member.current_membership?.end_date,
                  })}
                />
                <Link className="button button--ghost button--sm" to={`/members/${member.id}`}>
                  View
                </Link>
                {canManage && (
                  <button
                    className="button button--sm"
                    type="button"
                    onClick={() => setEditing(member)}
                  >
                    Edit
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        )}
        {!isPhone && (
        <div className="members__table-wrap jazba-desktop-table">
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
                  <td>
                    <Link className="members__link" to={`/members/${member.id}`}>
                      {member.member_code}
                    </Link>
                  </td>
                  <td>
                    <Link className="members__link" to={`/members/${member.id}`}>
                      {member.full_name}
                    </Link>
                  </td>
                  <td>{member.phone}</td>
                  <td>{member.joining_date}</td>
                  <td>
                    <span
                      className={
                        member.is_active
                          ? "members__status members__status--active"
                          : "members__status members__status--inactive"
                      }
                    >
                      {member.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="members__actions members__actions--end">
                      <WhatsAppNotifyButton
                        phone={member.phone}
                        reminderId={member.current_membership?.id ?? `member:${member.id}`}
                        vars={dueWhatsappVars({
                          fullName: member.full_name,
                          gymName,
                          currency,
                          amount: member.current_membership?.amount_outstanding,
                          planName: member.current_membership?.plan_name,
                          endDate: member.current_membership?.end_date,
                        })}
                      />
                      <Link
                        className="button button--ghost button--sm"
                        to={`/members/${member.id}`}
                      >
                        View
                      </Link>
                      {canManage && (
                        <button
                          className="button button--sm"
                          type="button"
                          onClick={() => setEditing(member)}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        </>
      )}
    </section>
  );
}
