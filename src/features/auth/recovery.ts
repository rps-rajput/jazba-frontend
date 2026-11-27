const RECOVERY_FLAG_KEY = "jazba_password_recovery";
const INVITE_FLAG_KEY = "jazba_invite_accept";

function urlHasType(type: string): boolean {
  if (typeof window === "undefined") return false;
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const queryParams = new URLSearchParams(window.location.search);
  return hashParams.get("type") === type || queryParams.get("type") === type;
}

/** Detect Supabase recovery redirect markers in the current URL. */
export function isRecoveryRedirectUrl(): boolean {
  return urlHasType("recovery");
}

/** Detect Supabase invite redirect markers in the current URL. */
export function isInviteRedirectUrl(): boolean {
  return urlHasType("invite");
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

export function markInviteAccept(): void {
  sessionStorage.setItem(INVITE_FLAG_KEY, "1");
}

export function clearInviteAcceptFlag(): void {
  sessionStorage.removeItem(INVITE_FLAG_KEY);
}

export function hasInviteAcceptFlag(): boolean {
  return sessionStorage.getItem(INVITE_FLAG_KEY) === "1";
}
