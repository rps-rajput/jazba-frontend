import { useNavigate } from "react-router-dom";

import { useAuth } from "./useAuth";

import "./AuthForm.scss";

/** Placeholder until Milestone 7 ships the gym onboarding form. */
export function OnboardingPlaceholderPage() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <section className="auth-form">
      <h2>Set up your gym</h2>
      <p className="auth-form__intro">
        You are signed in as {profile?.user.email ?? "your account"}. Gym onboarding comes next —
        create your gym name, contact details, and defaults.
      </p>
      <p className="auth-form__intro">
        This screen is a Phase 1 placeholder. The full onboarding form lands in the next milestone.
      </p>
      <div className="auth-form__actions">
        <button type="button" className="auth-form__submit" onClick={() => void handleSignOut()}>
          Sign out
        </button>
      </div>
    </section>
  );
}
