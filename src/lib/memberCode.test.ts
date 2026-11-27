import { describe, expect, it } from "vitest";

import { isValidMemberCode, normalizeMemberCode } from "./memberCode";

describe("memberCode", () => {
  it("trims and uppercases valid codes", () => {
    expect(normalizeMemberCode("  m00001 ")).toBe("M00001");
    expect(normalizeMemberCode("M123456789")).toBe("M123456789");
  });

  it("rejects shorthand and invalid shapes", () => {
    expect(() => normalizeMemberCode("1")).toThrow();
    expect(() => normalizeMemberCode("00001")).toThrow();
    expect(() => normalizeMemberCode("M1234")).toThrow();
    expect(() => normalizeMemberCode("M1234567890")).toThrow();
    expect(isValidMemberCode("M00001")).toBe(true);
    expect(isValidMemberCode("1")).toBe(false);
  });
});
