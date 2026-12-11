import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { acceptInvite } from "../../services/staffService";
import { useAuth } from "./useAuth";

import "./AuthForm.scss";

export function AcceptInvitePage() {
  const {
    status,
    session,
    inviteAccept,
    isConfigured,
    updatePassword,
    clearInviteAccept,
    refreshProfile,
  } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canAccept = Boolean(session) && inviteAccept;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      await acceptInvite();
      clearInviteAccept();
      await refreshProfile();
      navigate("/app", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to accept invitation.");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="auth-form">
        <h2>Accept invitation</h2>
        <p className="auth-form__intro">Checking your invite link…</p>
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <div className="auth-form">
        <h2>Accept invitation</h2>
        <p className="auth-form__error">
          Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
        </p>
      </div>
    );
  }

  if (!canAccept) {
    return (
      <div className="auth-form">
        <h2>Accept invitation</h2>
        <p className="auth-form__error">
          This invitation link is invalid, expired, or already used.
        </p>
        <div className="auth-form__links">
          <Link to="/login">Back to sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <h2>Set your password</h2>
      <p className="auth-form__intro">
        Finish joining your gym by choosing a password for your staff account.
      </p>
      {error && <p className="auth-form__error">{error}</p>}
      <label className="auth-form__field">
        <span>New password</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          required
        />
      </label>
      <label className="auth-form__field">
        <span>Confirm password</span>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          required
        />
      </label>
      <button className="auth-form__submit" type="submit" disabled={submitting}>
        {submitting ? "Saving…" : "Join gym"}
      </button>
    </form>
  );
}
