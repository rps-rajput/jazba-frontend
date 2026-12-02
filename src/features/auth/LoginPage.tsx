import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "./useAuth";

import "./AuthForm.scss";

export function LoginPage() {
  const { signIn, isConfigured } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <h2>Sign in</h2>
      <p className="auth-form__intro">Use your gym owner account to continue.</p>

      {!isConfigured && (
        <p className="auth-form__error">
          Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
        </p>
      )}
      {error && <p className="auth-form__error">{error}</p>}

      <div className="auth-form__field">
        <label htmlFor="login-email">Email</label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      <div className="auth-form__field">
        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          required
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      <div className="auth-form__actions">
        <button className="auth-form__submit" type="submit" disabled={submitting || !isConfigured}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </div>

      <div className="auth-form__links auth-form__links--end">
        {/* Accounts are provisioned by admin/invite — self-serve signup hidden for now.
        <Link to="/signup">Create account</Link>
        */}
        <Link to="/forgot-password">Forgot password</Link>
      </div>
    </form>
  );
}
