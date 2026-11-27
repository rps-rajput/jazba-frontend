export type PaymentMethod = "cash" | "upi" | "card" | "bank_transfer" | "other";

export type ExpenseCategory = {
  id: string;
  gym_id: string;
  display_name: string;
  default_key: string | null;
  is_default: boolean;
};

export type ExpenseAttachment = {
  id: string;
  status: string;
  original_filename: string;
  content_type: string;
  byte_size: number | null;
};

export type Expense = {
  id: string;
  gym_id: string;
  category_id: string;
  category: {
    id: string;
    display_name: string;
    default_key: string | null;
  } | null;
  title: string;
  amount: string;
  currency_code: string;
  method: string;
  expense_date: string;
  remarks: string | null;
  status: string;
  voided_at: string | null;
  void_reason: string | null;
  replaces_expense_id: string | null;
  recorded_by_user_id: string | null;
  attachments?: ExpenseAttachment[];
  chain?: Expense[];
  replacement?: Expense | null;
};

export type ExpenseListData = {
  items: Expense[];
  totals: {
    operating_total: string;
    currency_code: string;
  };
};

export type ExpenseRecordPayload = {
  category_id: string;
  title: string;
  amount: string;
  method: PaymentMethod;
  expense_date: string;
  remarks?: string | null;
  idempotency_key: string;
};

export type ExpenseCorrectPayload = ExpenseRecordPayload & {
  reason: string;
};

export type ExpenseVoidPayload = {
  reason: string;
  idempotency_key: string;
};

export const EXPENSE_PAYMENT_METHODS: PaymentMethod[] = [
  "cash",
  "upi",
  "card",
  "bank_transfer",
  "other",
];
