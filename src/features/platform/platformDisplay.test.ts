import { describe, expect, it } from "vitest";

import type { PlatformGymOwner, SupportAccessGrant } from "../../services/platformService";
import {
  activeSupportGrants,
  grantForGym,
  operationalStatusLabel,
  ownerContact,
  reasonIsValid,
} from "./platformDisplay";

const grant = (overrides: Partial<SupportAccessGrant> = {}): SupportAccessGrant => ({
  id: "g1",
  gym_id: "gym-1",
  actor_user_id: "u1",
  reason: "Investigate login",
  status: "active",
  started_at: "2026-11-28T00:00:00Z",
  ends_at: "2026-11-28T08:00:00Z",
  ended_at: null,
  read_only: true,
  ...overrides,
});

describe("platformDisplay", () => {
  it("labels operational gym status without trial language", () => {
    expect(operationalStatusLabel("active")).toBe("Active");
    expect(operationalStatusLabel("suspended")).toBe("Suspended");
    expect(operationalStatusLabel("active")).not.toMatch(/trial/i);
  });

  it("formats owner contact and treats missing owner as em dash", () => {
    const owner: PlatformGymOwner = {
      id: "o1",
      full_name: "Ada Owner",
      email: "ada@example.test",
      phone: "999",
    };
    expect(ownerContact(owner)).toContain("Ada Owner");
    expect(ownerContact(owner)).toContain("ada@example.test");
    expect(ownerContact(null)).toBe("—");
  });

  it("rejects blank reasons", () => {
    expect(reasonIsValid("   ")).toBe(false);
    expect(reasonIsValid("Non-payment hold")).toBe(true);
  });

  it("selects the active grant for a gym", () => {
    const grants = [
      grant({ id: "ended", status: "ended", gym_id: "gym-1" }),
      grant({ id: "live", gym_id: "gym-1" }),
      grant({ id: "other", gym_id: "gym-2" }),
    ];
    expect(activeSupportGrants(grants)).toHaveLength(2);
    expect(grantForGym(grants, "gym-1")?.id).toBe("live");
  });
});
