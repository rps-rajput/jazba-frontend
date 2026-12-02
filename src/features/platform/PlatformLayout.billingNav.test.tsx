import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import { AuthContext } from "../auth/authContext";
import { AppShell } from "../../layouts/AppShell";
import { platformAuthValue } from "./platformTestUtils";

describe("Platform sidebar billing nav", () => {
  afterEach(() => cleanup());

  it("exposes Billing navigation for platform admins in the sidebar", () => {
    render(
      <AuthContext.Provider value={platformAuthValue()}>
        <MemoryRouter initialEntries={["/platform"]}>
          <AppShell />
        </MemoryRouter>
      </AuthContext.Provider>,
    );
    const platformNav = screen.getByRole("navigation", { name: "Platform" });
    const billing = platformNav.querySelector('a[href="/platform/billing"]');
    expect(billing).toBeTruthy();
    expect(billing).toHaveTextContent("Billing");
  });
});
