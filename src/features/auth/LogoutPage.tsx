import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "./useAuth";

import "./AuthForm.scss";

export function LogoutPage() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    signOut()
      .then(() => {
        if (!cancelled) navigate("/login", { replace: true });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Unable to sign out.");
      });

    return () => {
      cancelled = true;
    };
  }, [navigate, signOut]);

  return (
    <div className="auth-form">
      <h2>Signing out</h2>
      {error ? (
        <>
          <p className="auth-form__error">{error}</p>
          <div className="auth-form__links">
            <Link to="/login">Go to sign in</Link>
          </div>
        </>
      ) : (
        <p className="auth-form__intro">Clearing your session…</p>
      )}
    </div>
  );
}
