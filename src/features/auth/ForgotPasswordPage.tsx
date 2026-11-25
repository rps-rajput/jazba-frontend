import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "./useAuth";

import "./AuthForm.scss";

export function ForgotPasswordPage() {
  const { resetPassword, isConfigured } = useAuth();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setInfo("If an account exists for that email, a reset link has been sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send reset email.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <h2>Forgot password</h2>
      <p className="auth-form__intro">We will email you a link to reset your password.</p>

      {!isConfigured && (
        <p className="auth-form__error">
          Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
        </p>
      )}
      {error && <p className="auth-form__error">{error}</p>}
      {info && <p className="auth-form__success">{info}</p>}

      <div className="auth-form__field">
        <label htmlFor="forgot-email">Email</label>
        <input
          id="forgot-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      <div className="auth-form__actions">
        <button className="auth-form__submit" type="submit" disabled={submitting || !isConfigured}>
          {submitting ? "Sending…" : "Send reset link"}
        </button>
      </div>

      <div className="auth-form__links">
        <Link to="/login">Back to sign in</Link>
      </div>
    </form>
  );
}
