import "server-only";
import { matchExample } from "@/content/examples";
import type { CritiqueResult } from "@/lib/ai/critique";
import type { Critique } from "@/lib/ai/schema";
import { planTitle, type PlanInput } from "@/lib/input";
import { scoreTrend, type ScoreSet } from "@/lib/scores";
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

/** What the free rules need (spec 6.1): Pro or not, and own non-failed versions per plan. */
export async function loadUsage(userId: string): Promise<{ isPro: boolean; ownVersionsByPlan: Record<string, number> }> {
  const db = createAdminClient();
  const [{ data: profile, error: pErr }, { data: rows, error: vErr }] = await Promise.all([
    db.from("profiles").select("is_pro").eq("id", userId).maybeSingle(),
    db
      .from("versions")
      .select("plan_id, plans!inner(user_id)")
      .eq("plans.user_id", userId)
      .eq("is_example", false)
      .neq("status", "failed"),
  ]);
  if (pErr) throw pErr;
  if (vErr) throw vErr;
  const ownVersionsByPlan: Record<string, number> = {};
  for (const row of rows ?? []) {
    const id = row.plan_id as string;
    ownVersionsByPlan[id] = (ownVersionsByPlan[id] ?? 0) + 1;
  }
  return { isPro: profile?.is_pro === true, ownVersionsByPlan };
}

/** Spec 3.4: an edit blocked by the paywall is kept on the plan, not thrown away. */
export async function saveDraft(userId: string, planId: string, plan: PlanInput): Promise<void> {
  const { error } = await createAdminClient()
    .from("plans")
    .update({ draft_offer: plan.offer, draft_channel: plan.channel })
    .eq("id", planId)
    .eq("user_id", userId);
  if (error) throw error;
}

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
      // A new version uses up any draft the paywall kept.
      await db
        .from("plans")
        .update({ updated_at: new Date().toISOString(), draft_offer: null, draft_channel: null })
        .eq("id", id);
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

/** Whether the signed-in user is Pro, read through row-level security. */
export async function loadIsPro(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("is_pro").maybeSingle();
  return data?.is_pro === true;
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

/** One row of "My plans" (spec 3.6). */
export type PlanSummary = {
  id: string;
  title: string;
  updatedAt: string;
  versionCount: number;
  latest: ScoreSet | null;
  totals: number[];
};

/** The signed-in user's plans, newest first, with their scores over time (RLS: own rows only). */
export async function loadMyPlans(): Promise<PlanSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plans")
    .select("id, title, updated_at, versions (n, status, critique)")
    .order("updated_at", { ascending: false })
    .order("n", { referencedTable: "versions", ascending: true });
  if (error || !data) return [];
  return (
    data as unknown as {
      id: string;
      title: string;
      updated_at: string;
      versions: { n: number; status: string; critique: Critique | null }[];
    }[]
  ).map((p) => {
    const scored = p.versions
      .filter((v) => v.status === "done" && v.critique)
      .map((v) => ({
        icp: v.critique!.scores.icp.score,
        channel: v.critique!.scores.channel.score,
        offer: v.critique!.scores.offer.score,
      }));
    return {
      id: p.id,
      title: p.title,
      updatedAt: p.updated_at,
      versionCount: p.versions.length,
      latest: scored.at(-1) ?? null,
      totals: scoreTrend(scored).totals,
    };
  });
}

/** The signed-in user's profile: null for a visitor with no session. */
export async function loadAccount(): Promise<{ email: string | null; isAnonymous: boolean; isPro: boolean } | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("is_pro").maybeSingle();
  return {
    email: data.user.email ?? null,
    isAnonymous: data.user.is_anonymous === true,
    isPro: profile?.is_pro === true,
  };
}
