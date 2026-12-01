import { cleanup, render, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PlatformLayout } from "./PlatformLayout";
import { PlatformAuthTree } from "./platformTestUtils";

vi.mock("../../services/platformService", () => ({
  listSupportAccess: vi.fn(async () => ({ data: { items: [] } })),
}));

describe("PlatformLayout billing nav", () => {
  afterEach(() => cleanup());

  it("exposes Billing navigation for platform admins", () => {
    render(
      <PlatformAuthTree initialEntries={["/platform"]}>
        <Routes>
          <Route path="/platform" element={<PlatformLayout />}>
            <Route index element={<p>dashboard</p>} />
          </Route>
        </Routes>
      </PlatformAuthTree>,
    );
    expect(screen.getByRole("link", { name: "Billing" })).toHaveAttribute(
      "href",
      "/platform/billing",
    );
  });
});
