import { afterEach, describe, expect, it } from "vitest";

import {
  DEFAULT_DUE_WHATSAPP_TEMPLATE,
  fillWhatsappTemplate,
  readWhatsappTemplate,
  resetWhatsappTemplate,
  whatsappDigits,
  whatsappHref,
  writeWhatsappTemplate,
} from "./whatsapp";

describe("whatsapp helpers", () => {
  it("normalizes stored gym phones to wa.me digits", () => {
    expect(whatsappDigits("919555000201")).toBe("919555000201");
    expect(whatsappDigits("+91 95550 00201")).toBe("919555000201");
    expect(whatsappDigits("")).toBeNull();
    expect(whatsappDigits("123")).toBeNull();
  });

  it("fills the default due reminder and builds a wa.me link", () => {
    const text = fillWhatsappTemplate(DEFAULT_DUE_WHATSAPP_TEMPLATE, {
      name: "Asha",
      gym: "Ruviq gym",
      currency: "INR",
      amount: "500.00",
      plan: "Monthly",
      due_date: "9 Dec 2026",
    });
    expect(text).toContain("Hi Asha");
    expect(text).toContain("INR 500.00");
    expect(whatsappHref("919555000201", text)).toMatch(
      /^https:\/\/wa\.me\/919555000201\?text=/,
    );
  });

  it("stores a custom template per gym", () => {
    writeWhatsappTemplate("g1", "Hello {name} from {gym}");
    expect(readWhatsappTemplate("g1")).toBe("Hello {name} from {gym}");
    expect(readWhatsappTemplate("g2")).toBe(DEFAULT_DUE_WHATSAPP_TEMPLATE);
    resetWhatsappTemplate("g1");
    expect(readWhatsappTemplate("g1")).toBe(DEFAULT_DUE_WHATSAPP_TEMPLATE);
  });
});

afterEach(() => {
  window.localStorage.clear();
});
