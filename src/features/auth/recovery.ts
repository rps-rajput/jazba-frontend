const RECOVERY_FLAG_KEY = "jazba_password_recovery";

/** Detect Supabase recovery redirect markers in the current URL. */
export function isRecoveryRedirectUrl(): boolean {
  if (typeof window === "undefined") return false;

  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const queryParams = new URLSearchParams(window.location.search);
  return hashParams.get("type") === "recovery" || queryParams.get("type") === "recovery";
}

export function markPasswordRecovery(): void {
  sessionStorage.setItem(RECOVERY_FLAG_KEY, "1");
}

export function clearPasswordRecoveryFlag(): void {
  sessionStorage.removeItem(RECOVERY_FLAG_KEY);
}

export function hasPasswordRecoveryFlag(): boolean {
  return sessionStorage.getItem(RECOVERY_FLAG_KEY) === "1";
}
