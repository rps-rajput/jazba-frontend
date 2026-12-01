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
      return status ? status.replaceAll("_", " ") : "No subscription";
  }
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

export function titleBillingInterval(interval: string | null | undefined): string {
  if (interval === "monthly") return "Monthly";
  if (interval === "quarterly") return "Quarterly";
  return interval ?? "—";
}

export function titleMemberCountBasis(basis: string): string {
  if (basis === "live_at_generation") return "Live count at invoice issue";
  if (basis === "period_end_snapshot") return "Period-end snapshot";
  return basis.replaceAll("_", " ");
}

export function formatMoney(currencyCode: string, amount: string): string {
  return `${currencyCode} ${amount}`;
}
