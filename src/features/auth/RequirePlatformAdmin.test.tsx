import { cleanup, render, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import { PlatformAuthTree, platformAuthValue } from "../platform/platformTestUtils";
import { RequirePlatformAdmin } from "./RequirePlatformAdmin";

describe("RequirePlatformAdmin", () => {
  afterEach(() => cleanup());

  it("blocks non-platform admins from the outlet", () => {
    render(
      <PlatformAuthTree value={platformAuthValue({ isPlatformAdmin: false })}>
        <Routes>
          <Route element={<RequirePlatformAdmin />}>
            <Route path="/platform" element={<p>secret dashboard</p>} />
          </Route>
        </Routes>
      </PlatformAuthTree>,
    );
    expect(screen.queryByText("secret dashboard")).toBeNull();
    expect(screen.getByText(/Platform Super Admin access is required/i)).toBeInTheDocument();
  });

  it("renders the outlet for platform admins", () => {
    render(
      <PlatformAuthTree>
        <Routes>
          <Route element={<RequirePlatformAdmin />}>
            <Route path="/platform" element={<p>secret dashboard</p>} />
          </Route>
        </Routes>
      </PlatformAuthTree>,
    );
    expect(screen.getByText("secret dashboard")).toBeInTheDocument();
  });
});
