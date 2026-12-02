export function titleCommercialStatus(status: string | null | undefined): string {
  switch (status) {
    case "configured":
      return "Configured";
    case "trialing":
      return "Trialing";
    case "active":
      return "Active (commercial period)";
    case "cancelled":
      return "Cancelled";
    default:
      return status ? status.replaceAll("_", " ") : "None";
  }
}

export function commercialStatusClass(status: string | null | undefined): string {
  if (status === "active") return "platform__status platform__status--active";
  if (status === "trialing") return "platform__status platform__status--warning";
  if (status === "cancelled") return "platform__status platform__status--suspended";
  return "platform__status";
}

export function titleInvoicePaymentStatus(status: string): string {
  switch (status) {
    case "issued":
      return "Unpaid";
    case "partially_paid":
      return "Partially paid";
    case "paid":
      return "Paid";
    default:
      return status.replaceAll("_", " ");
  }
}

export function invoicePaymentStatusClass(
  status: string,
  overdue = false,
): string {
  if (status === "paid") return "platform__status platform__status--active";
  if (status === "partially_paid") return "platform__status platform__status--warning";
  if (overdue || status === "issued") {
    return overdue
      ? "platform__status platform__status--suspended"
      : "platform__status platform__status--warning";
  }
  return "platform__status";
}

export function titleBillingInterval(interval: string | null | undefined): string {
  if (interval === "monthly") return "Monthly";
  if (interval === "quarterly") return "Quarterly";
  return interval ?? "—";
}

export function formatMoney(currencyCode: string, amount: string): string {
  return `${currencyCode} ${amount}`;
}

export function newIdempotencyKey(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
