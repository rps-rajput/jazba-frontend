import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { env, isSupabaseConfigured } from "./env";

let client: SupabaseClient | null = null;

/**
 * Returns a browser Supabase client using the public anon key only.
 * Never introduce the service-role key here.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!client) {
    client = createClient(env.supabaseUrl, env.supabaseAnonKey);
  }

  return client;
}
