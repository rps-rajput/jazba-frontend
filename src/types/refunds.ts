export type PaymentMethod = "cash" | "upi" | "card" | "bank_transfer" | "other";

export type MembershipRefund = {
  id: string;
  membership_id: string;
  member_id: string;
  amount: string;
  method: string;
  refunded_at: string | null;
  reason: string;
  status: string;
  void_reason: string | null;
};

export const REFUND_PAYMENT_METHODS: PaymentMethod[] = [
  "cash",
  "upi",
  "card",
  "bank_transfer",
  "other",
];
