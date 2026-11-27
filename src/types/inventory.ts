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

export const INVENTORY_PAYMENT_METHODS: PaymentMethod[] = [
  "cash",
  "upi",
  "card",
  "bank_transfer",
  "other",
];
