import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DashboardLiveClock } from "./DashboardLiveClock";

describe("DashboardLiveClock", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-02T04:45:08.000Z") });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows gym-local date and a ticking second", () => {
    render(<DashboardLiveClock timeZone="Asia/Kolkata" />);
    const clock = screen.getByTestId("dashboard-live-clock");
    expect(clock.textContent).toMatch(/2 Dec 2026/);
    expect(clock.textContent).toMatch(/10:15:08/);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(clock.textContent).toMatch(/10:15:09/);
  });
});
