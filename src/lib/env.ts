function requiredPublicEnv(name: "VITE_API_BASE_URL"): string {
  const value = import.meta.env[name];
  if (!value || !String(value).trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return String(value).trim();
}

function optionalPublicEnv(name: "VITE_SUPABASE_URL" | "VITE_SUPABASE_ANON_KEY"): string {
  const value = import.meta.env[name];
  return value ? String(value).trim() : "";
}

export const env = {
  apiBaseUrl: requiredPublicEnv("VITE_API_BASE_URL").replace(/\/$/, ""),
  supabaseUrl: optionalPublicEnv("VITE_SUPABASE_URL"),
  supabaseAnonKey: optionalPublicEnv("VITE_SUPABASE_ANON_KEY"),
};

export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}
