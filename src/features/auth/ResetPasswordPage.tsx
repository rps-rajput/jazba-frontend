import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "./useAuth";

import "./AuthForm.scss";

export function ResetPasswordPage() {
  const { status, session, passwordRecovery, isConfigured, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canReset = Boolean(session) && passwordRecovery;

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
      const result = await updatePassword(password);
      navigate(result.onboardingRequired ? "/onboarding" : "/app", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update password.");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="auth-form">
        <h2>Reset password</h2>
        <p className="auth-form__intro">Checking your recovery link…</p>
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <div className="auth-form">
        <h2>Reset password</h2>
        <p className="auth-form__error">
          Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
        </p>
      </div>
    );
  }

  if (!canReset) {
    return (
      <div className="auth-form">
        <h2>Reset password</h2>
        <p className="auth-form__error">
          This reset link is invalid or has expired. Request a new one to continue.
        </p>
        <div className="auth-form__links">
          <Link to="/forgot-password">Request a new reset link</Link>
          <Link to="/login">Back to sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <h2>Choose a new password</h2>
      <p className="auth-form__intro">
        Your recovery link is valid. Set a new password to finish signing in.
      </p>

      {error && <p className="auth-form__error">{error}</p>}

      <div className="auth-form__field">
        <label htmlFor="reset-password">New password</label>
        <input
          id="reset-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      <div className="auth-form__field">
        <label htmlFor="reset-confirm">Confirm password</label>
        <input
          id="reset-confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </div>

      <div className="auth-form__actions">
        <button className="auth-form__submit" type="submit" disabled={submitting}>
          {submitting ? "Updating…" : "Update password"}
        </button>
      </div>
    </form>
  );
}
