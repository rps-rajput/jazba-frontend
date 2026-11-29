import { describe, expect, it } from "vitest";

import {
  formatMoney,
  titleCommercialStatus,
  titleInvoicePaymentStatus,
  titleMemberCountBasis,
} from "./billingDisplay";

describe("billingDisplay", () => {
  it("distinguishes commercial active from invoice paid", () => {
    expect(titleCommercialStatus("active")).toBe("Active (commercial period)");
    expect(titleInvoicePaymentStatus("issued")).toBe("Unpaid");
    expect(titleInvoicePaymentStatus("paid")).toBe("Paid");
  });

  it("labels live-at-generation counts clearly", () => {
    expect(titleMemberCountBasis("live_at_generation")).toBe(
      "Live count at invoice issue",
    );
  });

  it("formats money with currency code", () => {
    expect(formatMoney("INR", "1200.00")).toBe("INR 1200.00");
  });
});
