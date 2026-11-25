import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "./useAuth";

import "./AuthForm.scss";

export function SignupPage() {
  const { signUp, isConfigured } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setInfo(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await signUp(email.trim(), password);
      setInfo("Account created. If email confirmation is enabled, check your inbox before signing in.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <h2>Create account</h2>
      <p className="auth-form__intro">Sign up to onboard your gym on JAZBA.</p>

      {!isConfigured && (
        <p className="auth-form__error">
          Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
        </p>
      )}
      {error && <p className="auth-form__error">{error}</p>}
      {info && <p className="auth-form__success">{info}</p>}

      <div className="auth-form__field">
        <label htmlFor="signup-email">Email</label>
        <input
          id="signup-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      <div className="auth-form__field">
        <label htmlFor="signup-password">Password</label>
        <input
          id="signup-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      <div className="auth-form__field">
        <label htmlFor="signup-confirm">Confirm password</label>
        <input
          id="signup-confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </div>

      <div className="auth-form__actions">
        <button className="auth-form__submit" type="submit" disabled={submitting || !isConfigured}>
          {submitting ? "Creating…" : "Create account"}
        </button>
      </div>

      <div className="auth-form__links">
        <Link to="/login">Already have an account? Sign in</Link>
      </div>
    </form>
  );
}
