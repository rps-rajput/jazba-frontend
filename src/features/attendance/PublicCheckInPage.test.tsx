import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setAccessTokenProvider } from "../../services/apiClient";
import { PublicCheckInPage } from "./PublicCheckInPage";

function renderPage(token = "tok123") {
  return render(
    <MemoryRouter initialEntries={[`/check-in/${token}`]}>
      <Routes>
        <Route path="/check-in/:token" element={<PublicCheckInPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("PublicCheckInPage", () => {
  beforeEach(() => {
    setAccessTokenProvider(() => "staff-secret-token");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const headers = new Headers(init?.headers);
        expect(headers.has("Authorization")).toBe(false);

        if (url.includes("/punches") && init?.method === "POST") {
          return new Response(
            JSON.stringify({
              data: {
                result: "recorded",
                member_code: "M00001",
                attendance_type: "in",
                shift: "morning",
                attendance_date: "2026-11-26",
                punched_at: "2026-11-26T00:30:00.000Z",
                branch_name: "Main",
              },
              meta: {},
            }),
            { status: 201, headers: { "Content-Type": "application/json" } },
          );
        }

        return new Response(
          JSON.stringify({
            data: {
              gym_name: "Test Gym",
              branch_name: "Main",
              timezone: "Asia/Kolkata",
              server_time: "2026-11-26T00:30:00.000Z",
              current_shift: "morning",
            },
            meta: {},
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }),
    );
  });

  afterEach(() => {
    setAccessTokenProvider(null);
    vi.unstubAllGlobals();
  });

  it("requires member ID and IN/OUT before submit, then clears after success", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Test Gym");

    const select = screen.getByLabelText(/attendance type/i);
    const options = Array.from(select.querySelectorAll("option")).map((option) => ({
      value: option.getAttribute("value"),
      label: option.textContent,
    }));
    expect(options).toEqual([
      { value: "", label: "Select IN or OUT" },
      { value: "in", label: "IN" },
      { value: "out", label: "OUT" },
    ]);

    const submit = screen.getByRole("button", { name: /submit/i });
    expect(submit).toBeDisabled();

    const memberInput = screen.getByLabelText(/member id/i);
    await user.type(memberInput, "m00001");
    expect(submit).toBeDisabled();

    await user.selectOptions(select, "in");
    expect(submit).toBeEnabled();

    await user.click(submit);

    await waitFor(() => {
      expect(screen.getByText(/Morning IN recorded at/i)).toBeInTheDocument();
    });
    expect(memberInput).toHaveValue("");

    const fetchMock = vi.mocked(fetch);
    expect(fetchMock).toHaveBeenCalled();
    for (const call of fetchMock.mock.calls) {
      const headers = new Headers(call[1]?.headers);
      expect(headers.has("Authorization")).toBe(false);
    }
  });
});
