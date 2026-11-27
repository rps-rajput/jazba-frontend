import { afterEach, describe, expect, it, vi } from "vitest";

import { recordExpense, createExpenseCategory } from "./expenseService";
import { createProduct, recordSale } from "./inventoryService";
import { recordRefund } from "./refundService";

function mockFetch() {
  const fetchMock = vi.fn(async () =>
    new Response(JSON.stringify({ data: {} }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function sentBody(fetchMock: ReturnType<typeof mockFetch>): unknown {
  const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
  return JSON.parse(init.body as string);
}

describe("Phase 3B write services send single-encoded JSON objects", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("expense category", async () => {
    const f = mockFetch();
    await createExpenseCategory("g1", "Rent");
    expect(sentBody(f)).toEqual({ display_name: "Rent" });
  });

  it("expense record", async () => {
    const f = mockFetch();
    const payload = {
      category_id: "c1",
      title: "t",
      amount: "10.00",
      method: "cash" as const,
      expense_date: "2026-11-01",
      idempotency_key: "k",
    };
    await recordExpense("g1", payload);
    expect(sentBody(f)).toEqual(payload);
  });

  it("product create and sale", async () => {
    const f = mockFetch();
    await createProduct("g1", { name: "Whey", selling_price: "10.00" });
    expect(sentBody(f)).toEqual({ name: "Whey", selling_price: "10.00" });
    const f2 = mockFetch();
    const sale = {
      product_id: "p",
      quantity: 1,
      unit_price: "10.00",
      method: "cash" as const,
      sale_date: "2026-11-01",
      idempotency_key: "k",
    };
    await recordSale("g1", sale);
    expect(sentBody(f2)).toEqual(sale);
  });

  it("refund record", async () => {
    const f = mockFetch();
    const payload = {
      membership_id: "m",
      amount: "5.00",
      method: "cash" as const,
      reason: "r",
      idempotency_key: "k",
    };
    await recordRefund("g1", payload);
    expect(sentBody(f)).toEqual(payload);
  });
});

describe("ApiClientError validation message", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("includes field-level reasons for VALIDATION_ERROR", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            error: {
              code: "VALIDATION_ERROR",
              message: "Request validation failed.",
              details: [{ loc: ["body", "amount"], msg: "Input should be greater than 0" }],
            },
          }),
          { status: 422, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    await expect(createExpenseCategory("g1", "x")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      message: "Request validation failed. amount: Input should be greater than 0",
    });
  });
});
