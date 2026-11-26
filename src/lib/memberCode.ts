const MEMBER_CODE_RE = /^M\d{5,9}$/;

export function normalizeMemberCode(raw: string): string {
  const code = raw.trim().toUpperCase();
  if (!MEMBER_CODE_RE.test(code)) {
    throw new Error("Member ID must be M followed by 5–9 digits");
  }
  return code;
}

export function isValidMemberCode(raw: string): boolean {
  try {
    normalizeMemberCode(raw);
    return true;
  } catch {
    return false;
  }
}
