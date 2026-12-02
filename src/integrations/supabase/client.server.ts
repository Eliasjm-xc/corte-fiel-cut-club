import { createClient } from "@supabase/supabase-js";

let _admin: ReturnType<typeof createClient> | undefined;

function createSupabaseAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!url || !serviceKey) {
    throw new Error(`Missing Supabase env vars: url=${!!url} key=${!!serviceKey}`);
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export const supabaseAdmin = new Proxy({} as ReturnType<typeof createClient>, {
  get(_, prop, receiver) {
    if (!_admin) _admin = createSupabaseAdminClient();
    return Reflect.get(_admin, prop, receiver);
  },
});
