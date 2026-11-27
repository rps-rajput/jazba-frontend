import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";

import { isSupabaseConfigured } from "../../lib/env";
import { getSupabaseClient } from "../../lib/supabaseClient";
import { ApiClientError, setAccessTokenProvider } from "../../services/apiClient";
import { bootstrapProfile, fetchMe } from "../../services/authService";
import type { AuthProfile } from "../../types/auth";

import { AuthContext, type AuthStatus } from "./authContext";
import {
  clearInviteAcceptFlag,
  clearPasswordRecoveryFlag,
  hasInviteAcceptFlag,
  hasPasswordRecoveryFlag,
  isInviteRedirectUrl,
  isRecoveryRedirectUrl,
  markInviteAccept,
  markPasswordRecovery,
} from "./recovery";

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

async function loadProfile(accessToken: string, preferBootstrap: boolean): Promise<AuthProfile> {
  if (preferBootstrap) {
    const response = await bootstrapProfile(accessToken);
    return response.data;
  }

  try {
    const response = await fetchMe(accessToken);
    return response.data;
  } catch (error) {
    if (error instanceof ApiClientError && error.code === "PROFILE_NOT_FOUND") {
      const response = await bootstrapProfile(accessToken);
      return response.data;
    }
    throw error;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() =>
    isSupabaseConfigured() ? "loading" : "unauthenticated",
  );
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [error, setError] = useState<string | null>(() =>
    isSupabaseConfigured()
      ? null
      : "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.",
  );
  const [passwordRecovery, setPasswordRecovery] = useState(
    () => hasPasswordRecoveryFlag() || isRecoveryRedirectUrl(),
  );
  const [inviteAccept, setInviteAccept] = useState(
    () => hasInviteAcceptFlag() || isInviteRedirectUrl(),
  );
  const preferBootstrapRef = useRef(false);
  const profileRequestId = useRef(0);

  const isConfigured = isSupabaseConfigured();

  const beginPasswordRecovery = useCallback(() => {
    markPasswordRecovery();
    setPasswordRecovery(true);
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    clearPasswordRecoveryFlag();
    setPasswordRecovery(false);
  }, []);

  const beginInviteAccept = useCallback(() => {
    markInviteAccept();
    setInviteAccept(true);
  }, []);

  const clearInviteAccept = useCallback(() => {
    clearInviteAcceptFlag();
    setInviteAccept(false);
  }, []);

  const syncProfile = useCallback(async (nextSession: Session | null, preferBootstrap: boolean) => {
    const requestId = ++profileRequestId.current;

    if (!nextSession?.access_token) {
      setSession(null);
      setProfile(null);
      setError(null);
      setStatus("unauthenticated");
      return;
    }

    setSession(nextSession);
    setStatus("loading");
    setError(null);

    try {
      const nextProfile = await loadProfile(nextSession.access_token, preferBootstrap);
      if (requestId !== profileRequestId.current) return;
      setProfile(nextProfile);
      setStatus("ready");
    } catch (err) {
      if (requestId !== profileRequestId.current) return;
      setProfile(null);
      setError(toErrorMessage(err, "Unable to load your profile."));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    setAccessTokenProvider(() => session?.access_token ?? null);
    return () => setAccessTokenProvider(null);
  }, [session]);

  useEffect(() => {
    if (!isConfigured) {
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      setStatus("unauthenticated");
      setError("Supabase client could not be created.");
      return;
    }

    let cancelled = false;

    if (isRecoveryRedirectUrl()) {
      beginPasswordRecovery();
    }
    if (isInviteRedirectUrl()) {
      beginInviteAccept();
    }

    client.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        void syncProfile(data.session, false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(toErrorMessage(err, "Unable to restore session."));
        setStatus("error");
      });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      if (cancelled) return;

      if (event === "PASSWORD_RECOVERY") {
        beginPasswordRecovery();
        void syncProfile(nextSession, false);
        return;
      }

      if (event === "SIGNED_OUT") {
        preferBootstrapRef.current = false;
        clearPasswordRecovery();
        clearInviteAccept();
        void syncProfile(null, false);
        return;
      }

      const preferBootstrap =
        preferBootstrapRef.current || event === "SIGNED_IN" || event === "USER_UPDATED";
      preferBootstrapRef.current = false;
      void syncProfile(nextSession, preferBootstrap);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [
    beginInviteAccept,
    beginPasswordRecovery,
    clearInviteAccept,
    clearPasswordRecovery,
    isConfigured,
    syncProfile,
  ]);

  const signIn = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Supabase is not configured.");
    preferBootstrapRef.current = true;
    clearPasswordRecovery();
    const { error: authError } = await client.auth.signInWithPassword({ email, password });
    if (authError) throw authError;
  }, [clearPasswordRecovery]);

  const signUp = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Supabase is not configured.");
    preferBootstrapRef.current = true;
    clearPasswordRecovery();
    const { error: authError } = await client.auth.signUp({ email, password });
    if (authError) throw authError;
  }, [clearPasswordRecovery]);

  const resetPassword = useCallback(async (email: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Supabase is not configured.");
    const redirectTo = `${window.location.origin}/reset-password`;
    const { error: authError } = await client.auth.resetPasswordForEmail(email, { redirectTo });
    if (authError) throw authError;
  }, []);

  const updatePassword = useCallback(
    async (password: string) => {
      const client = getSupabaseClient();
      if (!client) throw new Error("Supabase is not configured.");
      const { error: authError } = await client.auth.updateUser({ password });
      if (authError) throw authError;
      clearPasswordRecovery();
      preferBootstrapRef.current = false;
      const { data } = await client.auth.getSession();
      if (!data.session?.access_token) {
        throw new Error("Session expired after password update. Sign in with your new password.");
      }
      const nextProfile = await loadProfile(data.session.access_token, false);
      setSession(data.session);
      setProfile(nextProfile);
      setError(null);
      setStatus("ready");
      return { onboardingRequired: nextProfile.onboarding_required };
    },
    [clearPasswordRecovery],
  );

  const signOut = useCallback(async () => {
    const client = getSupabaseClient();
    clearPasswordRecovery();
    if (!client) {
      setSession(null);
      setProfile(null);
      setStatus("unauthenticated");
      return;
    }
    const { error: authError } = await client.auth.signOut();
    if (authError) throw authError;
  }, [clearPasswordRecovery]);

  const refreshProfile = useCallback(async () => {
    if (!session?.access_token) {
      await syncProfile(null, false);
      return;
    }

    const requestId = ++profileRequestId.current;
    try {
      const nextProfile = await loadProfile(session.access_token, false);
      if (requestId !== profileRequestId.current) return;
      setProfile(nextProfile);
      setError(null);
      setStatus("ready");
    } catch (err) {
      if (requestId !== profileRequestId.current) return;
      setError(toErrorMessage(err, "Unable to refresh your profile."));
      setStatus("error");
    }
  }, [session, syncProfile]);

  const value = useMemo(
    () => ({
      status,
      session,
      profile,
      error,
      accessToken: session?.access_token ?? null,
      onboardingRequired: profile?.onboarding_required ?? true,
      passwordRecovery,
      inviteAccept,
      isConfigured,
      isPlatformAdmin: profile?.is_platform_admin ?? false,
      modules: profile?.modules ?? {},
      permissions: profile?.permissions ?? [],
      signIn,
      signUp,
      resetPassword,
      updatePassword,
      clearPasswordRecovery,
      clearInviteAccept,
      signOut,
      refreshProfile,
    }),
    [
      status,
      session,
      profile,
      error,
      passwordRecovery,
      inviteAccept,
      isConfigured,
      clearInviteAccept,
      signIn,
      signUp,
      resetPassword,
      updatePassword,
      clearPasswordRecovery,
      signOut,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
