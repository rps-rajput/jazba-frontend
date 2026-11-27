import { createContext } from "react";
import type { Session } from "@supabase/supabase-js";

import type { AuthProfile } from "../../types/auth";

export type AuthStatus = "loading" | "ready" | "unauthenticated" | "error";

export type AuthContextValue = {
  status: AuthStatus;
  session: Session | null;
  profile: AuthProfile | null;
  error: string | null;
  accessToken: string | null;
  onboardingRequired: boolean;
  passwordRecovery: boolean;
  inviteAccept: boolean;
  isConfigured: boolean;
  isPlatformAdmin: boolean;
  modules: Record<string, boolean>;
  permissions: string[];
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<{ onboardingRequired: boolean }>;
  clearPasswordRecovery: () => void;
  clearInviteAccept: () => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
