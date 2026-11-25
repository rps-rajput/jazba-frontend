export type DurationUnit = "days" | "months";

export type MembershipPlan = {
  id: string;
  gym_id: string;
  name: string;
  duration_unit: DurationUnit;
  duration_value: number;
  price: string;
  currency_code: string;
  description: string | null;
  is_active: boolean;
  created_by_user_id: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type MembershipPlanCreatePayload = {
  name: string;
  duration_unit: DurationUnit;
  duration_value: number;
  price: string;
  currency_code?: string;
  description?: string | null;
};

export type MembershipPlanUpdatePayload = {
  name?: string;
  duration_unit?: DurationUnit;
  duration_value?: number;
  price?: string;
  currency_code?: string;
  description?: string | null;
  is_active?: boolean;
};

export type MembershipPlanListData = {
  items: MembershipPlan[];
};

export type PlanPreset = {
  label: string;
  duration_unit: DurationUnit;
  duration_value: number;
};

export const PLAN_PRESETS: PlanPreset[] = [
  { label: "Monthly", duration_unit: "months", duration_value: 1 },
  { label: "Quarterly", duration_unit: "months", duration_value: 3 },
  { label: "Half-yearly", duration_unit: "months", duration_value: 6 },
  { label: "Yearly", duration_unit: "months", duration_value: 12 },
];
