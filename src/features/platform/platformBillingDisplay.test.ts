import { describe, expect, it } from "vitest";

import {
  commercialStatusClass,
  formatMoney,
  invoicePaymentStatusClass,
  titleBillingInterval,
  titleCommercialStatus,
  titleInvoicePaymentStatus,
} from "./platformBillingDisplay";

describe("platformBillingDisplay", () => {
  it("labels commercial status distinctly from payment", () => {
    expect(titleCommercialStatus("active")).toBe("Active (commercial period)");
    expect(titleCommercialStatus("trialing")).toBe("Trialing");
    expect(titleCommercialStatus(null)).toBe("None");
    expect(commercialStatusClass("active")).toContain("platform__status--active");
    expect(commercialStatusClass("trialing")).toContain("platform__status--warning");
  });

  it("labels invoice payment status", () => {
    expect(titleInvoicePaymentStatus("issued")).toBe("Unpaid");
    expect(titleInvoicePaymentStatus("paid")).toBe("Paid");
    expect(titleInvoicePaymentStatus("partially_paid")).toBe("Partially paid");
    expect(invoicePaymentStatusClass("paid")).toContain("platform__status--active");
    expect(invoicePaymentStatusClass("issued", true)).toContain(
      "platform__status--suspended",
    );
  });

  it("formats interval and money", () => {
    expect(titleBillingInterval("monthly")).toBe("Monthly");
    expect(formatMoney("INR", "1030.00")).toBe("INR 1030.00");
  });
});
