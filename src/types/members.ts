export type MembershipSummary = {
  id: string;
  plan_id: string | null;
  plan_name: string;
  duration_unit: string;
  duration_value: number;
  base_price: string;
  discount_amount: string;
  agreed_price: string;
  start_date: string;
  end_date: string;
  status: string;
  status_reason: string | null;
  enrolled_at: string | null;
  /** Set when this membership replaced another one via plan upgrade. */
  supersedes_membership_id?: string | null;
  /** Pro-rated credit from the replaced plan (already inside discount_amount). */
  upgrade_credit_amount?: string;
  amount_due?: string;
  amount_paid?: string;
  amount_outstanding?: string;
  payment_status?: string;
};

export type Member = {
  id: string;
  gym_id: string;
  branch_id: string;
  member_code: string;
  full_name: string;
  phone: string;
  gender: string | null;
  date_of_birth: string | null;
  email: string | null;
  address_line: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  notes: string | null;
  joining_date: string;
  is_active: boolean;
  created_by_user_id: string | null;
  created_at: string | null;
  updated_at: string | null;
  /** Present only when caller has memberships.view (or implying grant / owner). */
  current_membership?: MembershipSummary | null;
  membership_history?: MembershipSummary[];
};

export type MemberCreatePayload = {
  full_name: string;
  phone: string;
  joining_date?: string | null;
};

export type MemberUpdatePayload = {
  full_name?: string;
  phone?: string;
  joining_date?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  email?: string | null;
  address_line?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  notes?: string | null;
};

export type MemberListData = {
  items: Member[];
};

export type DuplicatePhoneWarning = {
  code: "DUPLICATE_PHONE";
  message: string;
  members: Array<{
    id: string;
    member_code: string;
    full_name: string;
    is_active: boolean;
  }>;
};

export type MembershipFilter =
  | "active"
  | "expired"
  | "upcoming_expiration"
  | "without_active_membership"
  | "inactive_member";
