import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import { createMember } from "../../services/memberService";
import type { DuplicatePhoneWarning } from "../../types/members";

import "./MembersPage.scss";

export function MemberCreatePage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<DuplicatePhoneWarning | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!gymId) return;
    setSubmitting(true);
    setError(null);
    setWarning(null);
    try {
      const response = await createMember(gymId, {
        full_name: fullName.trim(),
        phone: phone.trim(),
      });
      const warnings = (response.meta.warnings as DuplicatePhoneWarning[] | undefined) ?? [];
      const duplicate = warnings.find((item) => item.code === "DUPLICATE_PHONE") ?? null;
      if (duplicate) {
        setWarning(duplicate);
      }
      navigate(`/members/${response.data.id}`, {
        replace: true,
        state: { duplicatePhoneWarning: duplicate },
      });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to create member.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!gymId) {
    return (
      <section className="members">
        <h2>New member</h2>
        <p className="members__empty">No gym is selected.</p>
      </section>
    );
  }

  return (
    <section className="members">
      <h2>New member</h2>
      <p className="members__intro">Only name and phone are required to register a member.</p>
      {error && <p className="members__error">{error}</p>}
      {warning && (
        <p className="members__warn">
          {warning.message} Existing:{" "}
          {warning.members.map((member) => member.member_code).join(", ")}
        </p>
      )}
      <form className="members__form" onSubmit={onSubmit}>
        <div className="members__field">
          <label htmlFor="member-name">Full name</label>
          <input
            id="member-name"
            required
            maxLength={200}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
        </div>
        <div className="members__field">
          <label htmlFor="member-phone">Phone</label>
          <input
            id="member-phone"
            required
            maxLength={30}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </div>
        <button className="members__submit" type="submit" disabled={submitting}>
          {submitting ? "Saving…" : "Register member"}
        </button>
        <Link className="members__link" to="/members">
          Cancel
        </Link>
      </form>
    </section>
  );
}
