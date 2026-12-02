import { afterEach, describe, expect, it } from "vitest";

import {
  dashboardLayoutKey,
  readHiddenWidgetIds,
  writeHiddenWidgetIds,
} from "./dashboardLayout";

describe("dashboardLayout storage", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("scopes prefs by user and gym", () => {
    expect(dashboardLayoutKey("u1", "g1")).toBe("jazba.dashboard.hidden.v1:u1:g1");
    expect(dashboardLayoutKey(undefined, undefined)).toBe(
      "jazba.dashboard.hidden.v1:anon:none",
    );
  });

  it("round-trips hidden ids and ignores invalid JSON", () => {
    const key = dashboardLayoutKey("u1", "g1");
    writeHiddenWidgetIds(key, ["attendance.visitors_today", "workspace.meta"]);
    expect(readHiddenWidgetIds(key)).toEqual([
      "attendance.visitors_today",
      "workspace.meta",
    ]);

    window.localStorage.setItem(key, "{not-json");
    expect(readHiddenWidgetIds(key)).toEqual([]);
  });
});
