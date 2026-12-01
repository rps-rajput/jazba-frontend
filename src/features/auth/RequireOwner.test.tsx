import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import { AuthContext } from "./authContext";
import { gymAuthValue, gymProfile } from "./gymAuthTestUtils";
import { RequireOwner } from "./RequireOwner";

function renderOwnerGuard(
  value = gymAuthValue(),
  initialEntries: string[] = ["/plans/new"],
) {
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/" element={<p>home</p>} />
          <Route element={<RequireOwner />}>
            <Route path="/plans/new" element={<p>owner content</p>} />
            <Route path="/attendance/qr" element={<p>qr content</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("RequireOwner", () => {
  afterEach(() => cleanup());

  it("allows an authenticated gym owner", () => {
    renderOwnerGuard(
      gymAuthValue({ profile: gymProfile("GYM_OWNER") }),
    );
    expect(screen.getByText("owner content")).toBeTruthy();
  });

  it("denies an employee", () => {
    renderOwnerGuard(
      gymAuthValue({
        profile: gymProfile("GYM_EMPLOYEE"),
        permissions: ["plans.view", "memberships.enroll"],
      }),
    );
    expect(screen.queryByText("owner content")).toBeNull();
    expect(screen.getByText(/Only the gym owner can access this page/i)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Back to dashboard/i })).toBeTruthy();
  });

  it("fails closed while authentication is loading", () => {
    renderOwnerGuard(
      gymAuthValue({ status: "loading", profile: null }),
    );
    expect(screen.queryByText("owner content")).toBeNull();
    expect(screen.getByText(/Checking your access/i)).toBeTruthy();
  });

  it("does not redirect-loop when unauthorized", () => {
    renderOwnerGuard(
      gymAuthValue({ profile: gymProfile("GYM_EMPLOYEE") }),
      ["/attendance/qr"],
    );
    expect(screen.queryByText("qr content")).toBeNull();
    expect(screen.getByText(/Only the gym owner can access this page/i)).toBeTruthy();
    expect(screen.queryByText("home")).toBeNull();
  });
});
