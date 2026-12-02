import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GymAuthTree, gymAuthValue, gymProfile } from "../auth/gymAuthTestUtils";
import { MembersPage } from "./MembersPage";

const listMembers = vi.fn();

vi.mock("../../services/memberService", () => ({
  listMembers: (...args: unknown[]) => listMembers(...args),
  updateMember: vi.fn(),
}));

const member = {
  id: "m1",
  gym_id: "gym-1",
  branch_id: "branch-1",
  member_code: "M00001",
  full_name: "Ada Member",
  phone: "9999999999",
  gender: null,
  date_of_birth: null,
  email: null,
  address_line: null,
  emergency_contact_name: null,
  emergency_contact_phone: null,
  notes: null,
  joining_date: "2026-01-01",
  is_active: true,
  created_by_user_id: null,
  created_at: null,
  updated_at: null,
};

describe("MembersPage create control", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    listMembers.mockReset();
    listMembers.mockResolvedValue({ data: { items: [member] }, meta: {} });
  });

  it("shows New member only with members.create", async () => {
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["members.view"],
        })}
      >
        <MembersPage />
      </GymAuthTree>,
    );
    await screen.findByRole("heading", { name: /Members/i });
    expect(screen.queryByRole("button", { name: /New member/i })).toBeNull();

    cleanup();
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["members.view", "members.create"],
        })}
      >
        <MembersPage />
      </GymAuthTree>,
    );
    expect(await screen.findByRole("button", { name: /New member/i })).toBeTruthy();
  });

  it("links member code to detail and shows Edit only with members.manage", async () => {
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["members.view"],
        })}
      >
        <MembersPage />
      </GymAuthTree>,
    );
    const code = await screen.findByRole("link", { name: "M00001" });
    expect(code).toHaveAttribute("href", "/members/m1");
    expect(screen.getByRole("link", { name: /^View$/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /^WhatsApp$/i })).toHaveAttribute(
      "href",
      expect.stringMatching(/^https:\/\/wa\.me\//),
    );
    expect(screen.queryByRole("button", { name: /^Edit$/i })).toBeNull();

    cleanup();
    render(
      <GymAuthTree
        value={gymAuthValue({
          profile: gymProfile("GYM_EMPLOYEE"),
          permissions: ["members.view", "members.manage"],
        })}
      >
        <MembersPage />
      </GymAuthTree>,
    );
    expect(await screen.findByRole("button", { name: /^Edit$/i })).toBeTruthy();
  });
});
