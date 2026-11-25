export type GymCreatePayload = {
  name: string;
  owner_full_name?: string;
  phone?: string;
  email?: string;
  address_line?: string;
  city?: string;
  state?: string;
  pin_code?: string;
  timezone?: string;
  currency_code?: string;
  financial_year_start_month?: number;
  opening_date?: string | null;
};

export type GymBranchSummary = {
  id: string;
  name: string;
  is_default: boolean;
  status: string;
};

export type GymSummary = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  pin_code: string | null;
  timezone: string;
  currency_code: string;
  financial_year_start_month: number;
  opening_date: string | null;
  status: string;
  role: string | null;
  branch: GymBranchSummary | null;
};
