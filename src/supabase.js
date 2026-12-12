import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";

export const SUPABASE_URL = "https://zszmxbiflhdongidkgph.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_H9ZnvdQ3zsUMxknBCS4yoA_buqvSOQO";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});
