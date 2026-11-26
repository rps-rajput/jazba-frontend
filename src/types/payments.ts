export type PaymentAllocation = {
  id: string;
  membership_id: string;
  amount: string;
};

export type PaymentReversal = {
  id: string;
  amount: string;
  reason: string;
  reversed_at: string | null;
  reversed_by_user_id?: string | null;
};

export type Payment = {
  id: string;
  gym_id: string;
  member_id: string;
  amount: string;
  currency_code: string;
  method: string;
  status: string;
  paid_at: string | null;
  note: string | null;
  receipt_number: string;
  idempotency_key: string;
  recorded_by_user_id: string | null;
  allocation: PaymentAllocation | null;
  reversal: PaymentReversal | null;
};

export type PaymentListData = {
  items: Payment[];
};

export type PaymentReceipt = {
  payment_id: string;
  receipt_number: string;
  status: string;
  amount: string;
  currency_code: string;
  method: string;
  paid_at: string | null;
  note: string | null;
  balance_due: string;
  gym: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    address_line: string | null;
    city: string | null;
    state: string | null;
    pin_code: string | null;
  };
  member: {
    id: string;
    member_code: string;
    full_name: string;
    phone: string;
  } | null;
  membership: {
    id: string;
    plan_name: string;
    start_date: string;
    end_date: string;
    agreed_price: string;
    amount_due: string;
    amount_paid: string;
    amount_outstanding: string;
    payment_status: string;
  } | null;
  generated_by: {
    user_id: string | null;
    full_name: string | null;
    email: string | null;
  };
  reversal: {
    id: string;
    amount: string;
    reason: string;
    reversed_at: string | null;
  } | null;
};
