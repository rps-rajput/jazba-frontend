import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GymAuthTree, gymAuthValue, gymProfile } from "../auth/gymAuthTestUtils";
import { MembersPage } from "./MembersPage";

const listMembers = vi.fn();

vi.mock("../../services/memberService", () => ({
  listMembers: (...args: unknown[]) => listMembers(...args),
}));

describe("MembersPage create control", () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    listMembers.mockReset();
    listMembers.mockResolvedValue({ data: { items: [] }, meta: {} });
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
    expect(screen.queryByRole("link", { name: /New member/i })).toBeNull();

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
    expect(await screen.findByRole("link", { name: /New member/i })).toBeTruthy();
  });
});
