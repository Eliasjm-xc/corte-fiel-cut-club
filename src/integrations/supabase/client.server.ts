import { createClient } from "@supabase/supabase-js";

export function createSupabaseAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!url || !serviceKey) {
    console.error("[Supabase] Missing env:", { hasUrl: !!url, hasKey: !!serviceKey, envKeys: Object.keys(process.env).filter(k => k.includes('SUPA')) });
    throw new Error(`Missing Supabase env vars: url=${!!url} key=${!!serviceKey}`);
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export const supabaseAdmin = createSupabaseAdminClient();
