import { describe, expect, it } from "vitest";

import {
  createServerOffsetClock,
  formatLiveClockInZone,
  formatTimeInZone,
  isWithinManualBackdateWindow,
  shiftForInstant,
} from "./gymTime";

describe("gymTime", () => {
  it("formats a live clock with seconds in the gym timezone", () => {
    const instant = new Date("2026-12-02T04:45:08.000Z"); // 10:15:08 IST
    const clock = formatLiveClockInZone(instant, "Asia/Kolkata");
    expect(clock.date).toMatch(/2 Dec 2026/);
    expect(clock.time).toMatch(/10:15:08/);
    expect(clock.zone).toMatch(/IST|GMT\+5:30|India/);
  });

  it("formats times in Asia/Kolkata and America/New_York", () => {
    const utc = "2026-11-26T06:30:00.000Z"; // 12:00 IST, 01:30 EST
    expect(formatTimeInZone(utc, "Asia/Kolkata")).toMatch(/12:00/);
    expect(formatTimeInZone(utc, "America/New_York")).toMatch(/1:30/);
  });

  it("classifies morning before noon and evening from noon", () => {
    // 11:59 IST = 06:29 UTC
    expect(shiftForInstant("2026-11-26T06:29:00.000Z", "Asia/Kolkata")).toBe("morning");
    // 12:00 IST = 06:30 UTC
    expect(shiftForInstant("2026-11-26T06:30:00.000Z", "Asia/Kolkata")).toBe("evening");
  });

  it("rolls the local date across midnight", () => {
    // 23:59 IST Nov 25 = 18:29 UTC Nov 25
    const late = formatTimeInZone("2026-11-25T18:29:00.000Z", "Asia/Kolkata", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    // 00:00 IST Nov 26 = 18:30 UTC Nov 25
    const early = formatTimeInZone("2026-11-25T18:30:00.000Z", "Asia/Kolkata", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    expect(late).not.toEqual(early);
  });

  it("uses server offset so a wrong device clock still tracks server time", () => {
    const serverTime = "2026-11-26T06:00:00.000Z";
    const wrongDeviceAtSync = Date.parse("2020-01-01T00:00:00.000Z");
    const clock = createServerOffsetClock(serverTime, wrongDeviceAtSync);
    const oneMinuteLaterOnDevice = wrongDeviceAtSync + 60_000;
    expect(clock.now(oneMinuteLaterOnDevice).toISOString()).toBe("2026-11-26T06:01:00.000Z");
  });

  it("rejects future and older-than-7-day punched_at values", () => {
    const now = new Date("2026-11-26T12:00:00.000Z");
    expect(
      isWithinManualBackdateWindow(new Date("2026-11-26T12:05:00.000Z"), now).ok,
    ).toBe(false);
    expect(
      isWithinManualBackdateWindow(new Date("2026-11-19T11:58:00.000Z"), now).ok,
    ).toBe(false);
    expect(
      isWithinManualBackdateWindow(new Date("2026-11-20T12:00:00.000Z"), now).ok,
    ).toBe(true);
  });
});

describe("monthStartInZone", () => {
  it("uses the gym-local calendar, not UTC", async () => {
    const { monthStartInZone, localDateInZone } = await import("./gymTime");
    // 2026-11-30 19:00 UTC is already 2026-12-01 00:30 in Asia/Kolkata.
    const instant = new Date("2026-11-30T19:00:00Z");
    expect(localDateInZone("Asia/Kolkata", instant)).toBe("2026-12-01");
    expect(monthStartInZone("Asia/Kolkata", instant)).toBe("2026-12-01");
    expect(monthStartInZone("UTC", instant)).toBe("2026-11-01");
  });
});
