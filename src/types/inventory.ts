export type PaymentMethod = "cash" | "upi" | "card" | "bank_transfer" | "other";

export type Product = {
  id: string;
  gym_id: string;
  name: string;
  description: string | null;
  selling_price: string;
  quantity_on_hand: number;
  stock_value?: string;
  average_cost?: string | null;
};

export type ProductPurchase = {
  id: string;
  product_id: string;
  quantity: number;
  total_cost?: string;
  unit_cost?: string;
  purchase_date: string;
  method: string;
  remarks: string | null;
  status: string;
  replacement_of_purchase_id: string | null;
  revision_count: number;
};

export type ProductSale = {
  id: string;
  product_id: string;
  quantity: number;
  unit_price: string;
  revenue_amount: string;
  cost_amount?: string;
  sale_date: string;
  method: string;
  remarks: string | null;
  status: string;
};

export type StockAdjustmentReason =
  | "damaged"
  | "expired"
  | "missing"
  | "count_correction";

export type StockAdjustment = {
  id: string;
  product_id: string;
  quantity: number;
  cost_amount?: string;
  reason_code: StockAdjustmentReason | string;
  remark: string;
  status: string;
  cancel_reason: string | null;
};

export const INVENTORY_PAYMENT_METHODS: PaymentMethod[] = [
  "cash",
  "upi",
  "card",
  "bank_transfer",
  "other",
];

export const STOCK_ADJUSTMENT_REASONS: StockAdjustmentReason[] = [
  "damaged",
  "expired",
  "missing",
  "count_correction",
];
