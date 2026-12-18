import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Supabase with the service role: bypasses row-level security. Server only, and only for
 * the writes spec 5 keeps on the server (versions, is_pro, usage_events, plans).
 */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
