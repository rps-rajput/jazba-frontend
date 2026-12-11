import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import { GymAuthTree, gymAuthValue } from "../auth/gymAuthTestUtils";
import { MarketingShell } from "../../layouts/MarketingShell";
import { monthlyPrice } from "./content";
import { LandingPage } from "./LandingPage";
import { PrivacyPage } from "./PrivacyPage";

function renderAt(path: string, status: "ready" | "unauthenticated") {
  return render(
    <GymAuthTree value={gymAuthValue({ status })} initialEntries={[path]}>
      <Routes>
        <Route element={<MarketingShell />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Route>
      </Routes>
    </GymAuthTree>,
  );
}

describe("monthlyPrice", () => {
  it("is flat ₹499 up to 100 active members", () => {
    expect(monthlyPrice(1)).toBe(499);
    expect(monthlyPrice(100)).toBe(499);
  });
  it("adds ₹20 per active member above 100", () => {
    expect(monthlyPrice(101)).toBe(519);
    expect(monthlyPrice(150)).toBe(1499);
  });
});

describe("LandingPage", () => {
  afterEach(cleanup);

  it("shows demo CTAs and login for guests, never a signup link", () => {
    const { container } = renderAt("/", "unauthenticated");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Run your gym");
    expect(screen.getAllByRole("link", { name: /book a/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /^login$/i }).length).toBeGreaterThan(0);
    expect(container.querySelector('a[href="/signup"]')).toBeNull();
  });

  it("offers Go to dashboard to signed-in users", () => {
    renderAt("/", "ready");
    expect(screen.getByRole("link", { name: /go to dashboard/i })).toHaveAttribute("href", "/app");
  });

  it("updates the price estimate from the slider", () => {
    renderAt("/", "unauthenticated");
    fireEvent.change(screen.getByLabelText(/active members/i), { target: { value: "150" } });
    expect(screen.getByText("₹1,499")).toBeInTheDocument();
  });

  it("renders the JAZBA privacy policy", () => {
    renderAt("/privacy", "unauthenticated");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("JAZBA Privacy Policy");
  });
});
