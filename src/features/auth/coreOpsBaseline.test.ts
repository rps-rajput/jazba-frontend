import { describe, expect, it } from "vitest";

import {
  CORE_OPS_BASELINE_PERMISSION_KEYS,
  defaultInvitePermissionSelection,
} from "./coreOpsBaseline";

describe("coreOpsBaseline", () => {
  it("exposes exactly the 13 approved keys", () => {
    expect(CORE_OPS_BASELINE_PERMISSION_KEYS).toHaveLength(13);
    expect(CORE_OPS_BASELINE_PERMISSION_KEYS).toContain("members.view");
    expect(CORE_OPS_BASELINE_PERMISSION_KEYS).toContain("payments.record");
    expect(CORE_OPS_BASELINE_PERMISSION_KEYS).toContain("attendance.edit");
    expect(CORE_OPS_BASELINE_PERMISSION_KEYS).not.toContain("expenses.view");
  });

  it("defaults invite selection to enabled baseline keys only", () => {
    const selected = defaultInvitePermissionSelection([
      { key: "members.view", module_enabled: true },
      { key: "members.create", module_enabled: true },
      { key: "expenses.view", module_enabled: true },
      { key: "payments.record", module_enabled: false },
    ]);
    expect(selected).toEqual(["members.view", "members.create"]);
    expect(selected).not.toContain("expenses.view");
    expect(selected).not.toContain("payments.record");
  });
});
