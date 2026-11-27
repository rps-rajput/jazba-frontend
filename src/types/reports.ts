export type CashFlowReport = {
  generated_at: string;
  from: string;
  to: string;
  timezone: string;
  currency_code: string;
  totals: {
    membership_receipts: string;
    product_sales: string;
    product_purchases: string;
    operating_expenses: string;
    membership_refunds: string;
    net_cash: string;
  };
  months: Array<{
    month: string;
    from: string;
    to: string;
    membership_receipts: string;
    product_sales: string;
    product_purchases: string;
    operating_expenses: string;
    membership_refunds: string;
    net_cash: string;
  }>;
  notes: string[];
};

export type EarningsReport = {
  generated_at: string;
  from: string;
  to: string;
  as_of: string;
  costs_included?: boolean;
  surplus_partial?: boolean;
  timezone: string;
  currency_code: string;
  totals: {
    gross_membership_earnings: string;
    membership_refunds: string;
    net_membership_earnings: string;
    product_sales: string;
    sale_cogs?: string;
    operating_expenses: string;
    stock_loss?: string;
    cogs_adjustments?: string;
    estimated_operating_surplus: string | null;
    partial_operating_surplus?: string | null;
  };
  months: Array<{
    month: string;
    from: string;
    to: string;
    gross_membership_earnings: string;
    membership_refunds: string;
    net_membership_earnings: string;
    product_sales: string;
    sale_cogs?: string;
    operating_expenses: string;
    stock_loss?: string;
    cogs_adjustments?: string;
    estimated_operating_surplus: string | null;
    partial_operating_surplus?: string | null;
  }>;
  notes: string[];
};

export type InventoryValuationReport = {
  generated_at: string;
  timezone: string;
  currency_code: string;
  snapshot: string;
  label: string;
  totals: {
    quantity_on_hand: number;
    stock_value: string;
  };
  items: Array<{
    product_id: string;
    name: string;
    quantity_on_hand: number;
    stock_value: string;
    average_cost: string | null;
  }>;
  notes: string[];
};

export type ProductProfitReport = {
  generated_at: string;
  from: string;
  to: string;
  timezone: string;
  currency_code: string;
  totals: {
    revenue: string;
    cogs: string;
    gross_profit: string;
  };
  items: Array<{
    product_id: string;
    name: string;
    quantity_sold: number;
    revenue: string;
    cogs: string;
    gross_profit: string;
  }>;
  notes: string[];
};
