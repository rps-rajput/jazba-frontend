import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";

import { isSupabaseConfigured } from "../../lib/env";
import { getSupabaseClient } from "../../lib/supabaseClient";
import { ApiClientError, setAccessTokenProvider } from "../../services/apiClient";
import { bootstrapProfile, fetchMe } from "../../services/authService";
import type { AuthProfile } from "../../types/auth";

import { AuthContext, type AuthStatus } from "./authContext";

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
  const preferBootstrapRef = useRef(false);
  const profileRequestId = useRef(0);

  const isConfigured = isSupabaseConfigured();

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

      if (event === "SIGNED_OUT") {
        preferBootstrapRef.current = false;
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
  }, [isConfigured, syncProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Supabase is not configured.");
    preferBootstrapRef.current = true;
    const { error: authError } = await client.auth.signInWithPassword({ email, password });
    if (authError) throw authError;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Supabase is not configured.");
    preferBootstrapRef.current = true;
    const { error: authError } = await client.auth.signUp({ email, password });
    if (authError) throw authError;
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const client = getSupabaseClient();
    if (!client) throw new Error("Supabase is not configured.");
    const redirectTo = `${window.location.origin}/login`;
    const { error: authError } = await client.auth.resetPasswordForEmail(email, { redirectTo });
    if (authError) throw authError;
  }, []);

  const signOut = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setSession(null);
      setProfile(null);
      setStatus("unauthenticated");
      return;
    }
    const { error: authError } = await client.auth.signOut();
    if (authError) throw authError;
  }, []);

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
      isConfigured,
      signIn,
      signUp,
      resetPassword,
      signOut,
      refreshProfile,
    }),
    [
      status,
      session,
      profile,
      error,
      isConfigured,
      signIn,
      signUp,
      resetPassword,
      signOut,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
