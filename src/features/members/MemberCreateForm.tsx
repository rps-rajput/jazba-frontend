import { useState, type FormEvent } from "react";

import { ApiClientError } from "../../services/apiClient";
import { createMember } from "../../services/memberService";
import type { DuplicatePhoneWarning, Member } from "../../types/members";

type Props = {
  gymId: string;
  onCreated: (member: Member, warning: DuplicatePhoneWarning | null) => void;
  onCancel: () => void;
};

export function MemberCreateForm({ gymId, onCreated, onCancel }: Props) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<DuplicatePhoneWarning | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      onCreated(response.data, duplicate);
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

  return (
    <form className="members__form members__form--modal" onSubmit={onSubmit}>
      <p className="members__intro">Only name and phone are required to register a member.</p>
      {error && <p className="members__error">{error}</p>}
      {warning && (
        <p className="members__warn">
          {warning.message} Existing:{" "}
          {warning.members.map((member) => member.member_code).join(", ")}
        </p>
      )}
      <div className="members__field">
        <label htmlFor="member-name">
          Full name <span className="members__required" aria-hidden="true">*</span>
        </label>
        <input
          id="member-name"
          required
          maxLength={200}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />
      </div>
      <div className="members__field">
        <label htmlFor="member-phone">
          Phone <span className="members__required" aria-hidden="true">*</span>
        </label>
        <input
          id="member-phone"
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
          {submitting ? "Saving…" : "Register member"}
        </button>
      </div>
    </form>
  );
}
