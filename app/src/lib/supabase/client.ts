import { createBrowserClient } from "@supabase/ssr";

/** Supabase in the browser. The session lives in cookies, so the server sees the same user. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

/**
 * Makes sure there is a user before a critique is requested. A visitor becomes a Supabase
 * anonymous user only when they press the button, never on page load (spec 7, G20).
 */
/** "ok", or why the visitor couldn't get a session: Supabase's hourly sign-in cap, or anything else. */
export async function ensureUser(): Promise<"ok" | "rate_limited" | "failed"> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (data.session) return "ok";
  const { error } = await supabase.auth.signInAnonymously();
  if (!error) return "ok";
  return error.status === 429 ? "rate_limited" : "failed";
}
