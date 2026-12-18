/**
 * Row-level security check (plan step 5 proof): user B gets nothing for user A's plan.
 * Run: npx tsx --env-file=.env.local scripts/rls-check.mts
 *
 * Uses the real Supabase project: makes two anonymous users and one plan, checks what each
 * can read and write, then deletes both users (their plans go with them). Prints no keys.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

async function anonUser(): Promise<{ client: SupabaseClient; id: string }> {
  const client = createClient(url, publishable, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signInAnonymously();
  if (error || !data.user) throw new Error(`anonymous sign-in failed: ${error?.message}`);
  return { client, id: data.user.id };
}

const users: string[] = [];
try {
  const a = await anonUser();
  const b = await anonUser();
  users.push(a.id, b.id);

  const { data: profile } = await admin.from("profiles").select("id, is_pro").eq("id", a.id).maybeSingle();
  check("the trigger made a profile for a new user", profile?.id === a.id && profile.is_pro === false);

  const { data: plan, error: planErr } = await admin
    .from("plans")
    .insert({ user_id: a.id, title: "RLS check plan [test]" })
    .select("id")
    .single();
  if (planErr) throw planErr;
  const { error: vErr } = await admin.from("versions").insert({
    plan_id: plan.id,
    n: 1,
    offer_text: "test offer",
    channel_text: "test channel",
    status: "done",
  });
  if (vErr) throw vErr;

  const aPlans = await a.client.from("plans").select("id, versions (id)").eq("id", plan.id);
  check("A reads their own plan and its version", aPlans.data?.length === 1 && aPlans.data[0].versions.length === 1);

  const bPlans = await b.client.from("plans").select("id").eq("id", plan.id);
  check("B gets no rows for A's plan", !bPlans.error && bPlans.data?.length === 0);

  const bVersions = await b.client.from("versions").select("id").eq("plan_id", plan.id);
  check("B gets no rows for A's versions", !bVersions.error && bVersions.data?.length === 0);

  const bProfile = await b.client.from("profiles").select("id").eq("id", a.id);
  check("B can't read A's profile", !bProfile.error && bProfile.data?.length === 0);

  const bInsert = await b.client.from("plans").insert({ user_id: b.id, title: "should fail" });
  check("a user can't write plans directly", bInsert.error !== null);

  const aInsert = await a.client.from("versions").insert({
    plan_id: plan.id, n: 2, offer_text: "x", channel_text: "y",
  });
  check("a user can't write versions directly", aInsert.error !== null);

  const aPro = await a.client.from("profiles").update({ is_pro: true }).eq("id", a.id).select();
  check("a user can't make themselves Pro", aPro.error !== null || aPro.data?.length === 0);

  const aUsage = await a.client.from("usage_events").select("id");
  check("a user can't read usage_events", aUsage.error !== null || aUsage.data?.length === 0);
} catch (error) {
  failures++;
  console.error("FAIL  setup:", error instanceof Error ? error.message : error);
} finally {
  for (const id of users) await admin.auth.admin.deleteUser(id);
  console.log(`cleaned up ${users.length} test users`);
}

console.log(failures ? `\n${failures} check(s) failed` : "\nAll RLS checks passed");
process.exit(failures ? 1 : 0);
