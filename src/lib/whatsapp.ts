import { formatCalendarDate } from "./gymTime";

export const DEFAULT_DUE_WHATSAPP_TEMPLATE =
  "Hi {name}, this is a gentle reminder from {gym}. Your fee of {currency} {amount} for {plan} is due on {due_date}. Please pay at your earliest convenience. Thank you!";

export const WHATSAPP_PLACEHOLDERS = [
  "name",
  "gym",
  "currency",
  "amount",
  "plan",
  "due_date",
] as const;

export type WhatsappPlaceholder = (typeof WHATSAPP_PLACEHOLDERS)[number];

export type WhatsappTemplateVars = Record<WhatsappPlaceholder, string>;

const TEMPLATE_PREFIX = "jazba.whatsapp.dueTemplate.v1";

export function whatsappTemplateKey(gymId?: string): string {
  return `${TEMPLATE_PREFIX}:${gymId ?? "none"}`;
}

export function readWhatsappTemplate(gymId?: string): string {
  if (typeof window === "undefined") return DEFAULT_DUE_WHATSAPP_TEMPLATE;
  try {
    const raw = window.localStorage.getItem(whatsappTemplateKey(gymId));
    if (raw && raw.trim()) return raw;
  } catch {
    /* ignore */
  }
  return DEFAULT_DUE_WHATSAPP_TEMPLATE;
}

export function writeWhatsappTemplate(gymId: string | undefined, text: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(whatsappTemplateKey(gymId), text);
  } catch {
    /* ignore quota / private mode */
  }
}

export function resetWhatsappTemplate(gymId?: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(whatsappTemplateKey(gymId));
  } catch {
    /* ignore */
  }
}

export function whatsappDigits(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

export function fillWhatsappTemplate(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? `{${key}}`);
}

export function whatsappHref(phoneDigits: string, text: string): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`;
}

export function dueWhatsappVars(params: {
  fullName?: string | null;
  gymName: string;
  currency: string;
  amount?: string | null;
  planName?: string | null;
  endDate?: string | null;
}): WhatsappTemplateVars {
  return {
    name: params.fullName?.trim() || "there",
    gym: params.gymName,
    currency: params.currency,
    amount: params.amount?.trim() || "0.00",
    plan: params.planName?.trim() || "membership",
    due_date: params.endDate ? formatCalendarDate(params.endDate) : "your next due date",
  };
}
