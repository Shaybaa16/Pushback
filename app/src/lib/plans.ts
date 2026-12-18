import "server-only";
import { matchExample } from "@/content/examples";
import type { CritiqueResult } from "@/lib/ai/critique";
import type { Critique } from "@/lib/ai/schema";
import { planTitle, type PlanInput } from "@/lib/input";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** What the plan page needs for one version (spec 5, `versions`). */
export type VersionRow = {
  id: string;
  n: number;
  offer_text: string;
  channel_text: string;
  is_example: boolean;
  status: "pending" | "done" | "failed";
  critique: Critique | null;
  created_at: string;
};

export type PlanWithVersions = {
  id: string;
  title: string;
  draft_offer: string | null;
  draft_channel: string | null;
  versions: VersionRow[];
};

export class PlanNotFoundError extends Error {}

/**
 * Creates the plan (when `planId` is null) and a `pending` version before the AI is called
 * (G19). The server writes with the service role, after checking the plan is this user's.
 */
export async function startVersion(
  userId: string,
  planId: string | null,
  plan: PlanInput,
): Promise<{ planId: string; versionId: string; n: number }> {
  const db = createAdminClient();

  let id = planId;
  if (id) {
    const { data, error } = await db.from("plans").select("id").eq("id", id).eq("user_id", userId).maybeSingle();
    if (error) throw error;
    if (!data) throw new PlanNotFoundError();
  } else {
    const { data, error } = await db
      .from("plans")
      .insert({ user_id: userId, title: planTitle(plan.offer) })
      .select("id")
      .single();
    if (error) throw error;
    id = data.id as string;
  }

  // n = last + 1; the unique (plan_id, n) constraint catches a double submit, so retry once.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: last } = await db
      .from("versions")
      .select("n")
      .eq("plan_id", id)
      .order("n", { ascending: false })
      .limit(1)
      .maybeSingle();
    const n = ((last?.n as number | undefined) ?? 0) + 1;
    const { data, error } = await db
      .from("versions")
      .insert({
        plan_id: id,
        n,
        offer_text: plan.offer,
        channel_text: plan.channel,
        is_example: matchExample(plan) !== null,
        status: "pending",
      })
      .select("id")
      .single();
    if (!error) {
      await db.from("plans").update({ updated_at: new Date().toISOString() }).eq("id", id);
      return { planId: id, versionId: data.id as string, n };
    }
    if (error.code !== "23505") throw error; // not a unique clash
  }
  throw new Error("could not number the version");
}

export async function finishVersion(versionId: string, result: CritiqueResult): Promise<void> {
  const { scores } = result.critique;
  const { error } = await createAdminClient()
    .from("versions")
    .update({
      status: "done",
      critique: result.critique,
      score_icp: scores.icp.score,
      score_channel: scores.channel.score,
      score_offer: scores.offer.score,
      model: result.model,
      guide_version: result.guideVersion,
      // The whole answer arrives at once [S1], so the first token is the whole critique.
      ms_to_first_token: result.msTotal,
    })
    .eq("id", versionId);
  if (error) throw error;
}

/** A failed critique doesn't count toward the free limits (spec 5). */
export async function failVersion(versionId: string): Promise<void> {
  await createAdminClient().from("versions").update({ status: "failed" }).eq("id", versionId);
}

/** Loads a plan as the signed-in user (row-level security), or null if it isn't theirs. */
export async function loadPlan(planId: string): Promise<PlanWithVersions | null> {
  if (!/^[0-9a-f-]{36}$/i.test(planId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plans")
    .select(
      "id, title, draft_offer, draft_channel, versions (id, n, offer_text, channel_text, is_example, status, critique, created_at)",
    )
    .eq("id", planId)
    .order("n", { referencedTable: "versions", ascending: true })
    .maybeSingle();
  if (error || !data) return null;
  return data as unknown as PlanWithVersions;
}
