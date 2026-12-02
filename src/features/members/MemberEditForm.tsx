import { useState, type FormEvent } from "react";

import { ApiClientError } from "../../services/apiClient";
import { updateMember } from "../../services/memberService";
import type { DuplicatePhoneWarning, Member } from "../../types/members";

type Props = {
  gymId: string;
  member: Member;
  onSaved: (member: Member, warning: DuplicatePhoneWarning | null) => void;
  onCancel: () => void;
};

export function MemberEditForm({ gymId, member, onSaved, onCancel }: Props) {
  const [fullName, setFullName] = useState(member.full_name);
  const [phone, setPhone] = useState(member.phone);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<DuplicatePhoneWarning | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setWarning(null);
    try {
      const response = await updateMember(gymId, member.id, {
        full_name: fullName.trim(),
        phone: phone.trim(),
      });
      const warnings = (response.meta.warnings as DuplicatePhoneWarning[] | undefined) ?? [];
      const duplicate = warnings.find((item) => item.code === "DUPLICATE_PHONE") ?? null;
      if (duplicate) setWarning(duplicate);
      onSaved(response.data, duplicate);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to update member.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="members__form members__form--modal" onSubmit={onSubmit}>
      <p className="members__intro">
        Update name or phone for {member.member_code}.
      </p>
      {error && <p className="members__error">{error}</p>}
      {warning && (
        <p className="members__warn">
          {warning.message} Existing:{" "}
          {warning.members.map((row) => row.member_code).join(", ")}
        </p>
      )}
      <div className="members__field">
        <label htmlFor="edit-member-name">
          Full name <span className="members__required" aria-hidden="true">*</span>
        </label>
        <input
          id="edit-member-name"
          required
          maxLength={200}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />
      </div>
      <div className="members__field">
        <label htmlFor="edit-member-phone">
          Phone <span className="members__required" aria-hidden="true">*</span>
        </label>
        <input
          id="edit-member-phone"
          required
          maxLength={30}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
      </div>
      <div className="members__actions members__actions--end">
        <button
          className="button button--secondary"
          type="button"
          disabled={submitting}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button className="button" type="submit" disabled={submitting}>
          {submitting ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
