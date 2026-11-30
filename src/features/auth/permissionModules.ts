/** Maps permission key prefixes to Level-1 module keys (catalogue parity). */

const PREFIX_TO_MODULE: Record<string, string> = {
  expenses: "expenses",
  refunds: "expenses",
  products: "inventory",
  purchases: "inventory",
  sales: "inventory",
  stock: "inventory",
  inventory: "inventory",
  reports: "financial_reports",
  members: "core_ops",
  memberships: "core_ops",
  plans: "core_ops",
  payments: "core_ops",
  attendance: "core_ops",
};

export const MODULE_LABELS: Record<string, string> = {
  expenses: "Expenses & refunds",
  inventory: "Inventory",
  financial_reports: "Financial reports",
  staff_accounts: "Staff accounts",
  core_ops: "Core gym operations",
};

/** Resolve permission key → Level-1 module key, or null if unmapped. */
export function moduleKeyForPermission(permissionKey: string): string | null {
  const prefix = permissionKey.split(".")[0] ?? "";
  return PREFIX_TO_MODULE[prefix] ?? null;
}
