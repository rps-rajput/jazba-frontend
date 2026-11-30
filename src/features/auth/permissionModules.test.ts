import { describe, expect, it } from "vitest";

import { MODULE_LABELS, moduleKeyForPermission } from "./permissionModules";

describe("permissionModules", () => {
  it("labels core_ops and preserves Phase 3B module labels", () => {
    expect(MODULE_LABELS.core_ops).toBe("Core gym operations");
    expect(MODULE_LABELS.expenses).toBe("Expenses & refunds");
    expect(MODULE_LABELS.inventory).toBe("Inventory");
    expect(MODULE_LABELS.financial_reports).toBe("Financial reports");
    expect(MODULE_LABELS.staff_accounts).toBe("Staff accounts");
  });

  it("maps Phase 2/3A permission prefixes to core_ops", () => {
    for (const key of [
      "members.view",
      "members.create",
      "members.manage",
      "memberships.view",
      "memberships.enroll",
      "memberships.renew",
      "memberships.manage",
      "plans.view",
      "payments.view",
      "payments.record",
      "attendance.view",
      "attendance.record",
      "attendance.edit",
    ]) {
      expect(moduleKeyForPermission(key)).toBe("core_ops");
    }
  });

  it("preserves Phase 3B permission-to-module mappings", () => {
    expect(moduleKeyForPermission("expenses.view")).toBe("expenses");
    expect(moduleKeyForPermission("expenses.create")).toBe("expenses");
    expect(moduleKeyForPermission("refunds.view")).toBe("expenses");
    expect(moduleKeyForPermission("refunds.record")).toBe("expenses");
    expect(moduleKeyForPermission("products.view")).toBe("inventory");
    expect(moduleKeyForPermission("purchases.record")).toBe("inventory");
    expect(moduleKeyForPermission("sales.void")).toBe("inventory");
    expect(moduleKeyForPermission("stock.adjust")).toBe("inventory");
    expect(moduleKeyForPermission("inventory.costs.view")).toBe("inventory");
    expect(moduleKeyForPermission("reports.cash_flow.view")).toBe(
      "financial_reports",
    );
    expect(moduleKeyForPermission("reports.earnings.view")).toBe(
      "financial_reports",
    );
    expect(moduleKeyForPermission("reports.inventory_valuation.view")).toBe(
      "financial_reports",
    );
  });

  it("returns null for unknown prefixes", () => {
    expect(moduleKeyForPermission("billing.view")).toBeNull();
    expect(moduleKeyForPermission("platform.admin")).toBeNull();
  });
});
