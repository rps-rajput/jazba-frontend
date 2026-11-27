export type AuthUser = {
  id: string;
  auth_user_id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  status: string;
  is_platform_admin: boolean;
};

export type AuthMembership = {
  id: string;
  gym_id: string;
  branch_id: string;
  role: string;
  status: string;
  gym_name: string | null;
};

export type AuthCurrentGym = {
  id: string;
  name: string;
  status: string;
  timezone: string;
  currency_code: string;
  role: string;
  branch_id: string;
  membership_id: string;
};

export type AuthProfile = {
  user: AuthUser;
  memberships: AuthMembership[];
  current_gym: AuthCurrentGym | null;
  onboarding_required: boolean;
  is_platform_admin: boolean;
  modules?: Record<string, boolean>;
  permissions?: string[];
};
