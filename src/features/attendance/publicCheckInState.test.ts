import { describe, expect, it } from "vitest";

import {
  initialPublicCheckInState,
  publicCheckInReducer,
} from "./publicCheckInState";

describe("publicCheckInState", () => {
  it("maps lookup and punch error codes to UI states", () => {
    const start = initialPublicCheckInState();
    expect(start.view.kind).toBe("loading");

    expect(
      publicCheckInReducer(start, {
        type: "lookup_error",
        code: "QR_INVALID",
        message: "gone",
      }).view.kind,
    ).toBe("qr_invalid");

    expect(
      publicCheckInReducer(start, {
        type: "lookup_error",
        code: "ATTENDANCE_NOT_CONFIGURED",
        message: "off",
      }).view.kind,
    ).toBe("not_configured");

    const ready = publicCheckInReducer(start, { type: "lookup_ok" });
    expect(
      publicCheckInReducer(ready, {
        type: "punch_error",
        code: "MEMBER_NOT_FOUND",
        message: "nope",
      }).view,
    ).toEqual({ kind: "form_error", message: "nope" });

    expect(
      publicCheckInReducer(ready, {
        type: "punch_error",
        code: "MEMBERSHIP_NOT_ACTIVE",
        message: "expired",
      }).view.kind,
    ).toBe("form_error");

    expect(
      publicCheckInReducer(ready, {
        type: "punch_error",
        code: "RATE_LIMITED",
        message: "slow down",
      }).view.kind,
    ).toBe("rate_limited");
  });

  it("formats success and duplicate messages", () => {
    const ready = publicCheckInReducer(initialPublicCheckInState(), { type: "lookup_ok" });
    const base = {
      id: "1",
      member_code: "M00001",
      attendance_type: "in" as const,
      shift: "morning" as const,
      attendance_date: "2026-11-26",
      punched_at: "2026-11-26T00:30:00.000Z",
      branch_name: "Main",
    };

    const success = publicCheckInReducer(ready, {
      type: "punch_ok",
      timeZone: "Asia/Kolkata",
      result: { ...base, result: "recorded" },
    });
    expect(success.view.kind).toBe("success");
    if (success.view.kind === "success") {
      expect(success.view.message).toMatch(/^Morning IN recorded at /);
    }

    const duplicate = publicCheckInReducer(ready, {
      type: "punch_ok",
      timeZone: "Asia/Kolkata",
      result: { ...base, result: "duplicate" },
    });
    expect(duplicate.view.kind).toBe("duplicate");
    if (duplicate.view.kind === "duplicate") {
      expect(duplicate.view.message).toMatch(/^Already recorded: Morning IN at /);
    }
  });
});
