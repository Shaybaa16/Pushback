import { createAdminClient } from "@/lib/supabase/admin";
import { currentUserId } from "@/lib/supabase/server";

/**
 * POST /api/claim  { anonToken }  (spec 7, G8)
 * After a visitor signs in to an existing account at the paywall, moves the plans of the
 * anonymous user they were before onto that account. The old session token proves they
 * owned the anonymous user; only anonymous users can be claimed.
 */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "no_session" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { anonToken?: unknown };
  if (typeof body.anonToken !== "string" || !body.anonToken) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data, error } = await db.auth.getUser(body.anonToken);
  const anon = data.user;
  if (error || !anon || anon.is_anonymous !== true || anon.id === userId) {
    return Response.json({ error: "not_claimable" }, { status: 403 });
  }

  const { data: moved, error: moveError } = await db
    .from("plans")
    .update({ user_id: userId })
    .eq("user_id", anon.id)
    .select("id");
  if (moveError) {
    console.error("claim failed", moveError.code);
    return Response.json({ error: "claim_failed" }, { status: 500 });
  }
  return Response.json({ moved: moved?.length ?? 0 });
}
