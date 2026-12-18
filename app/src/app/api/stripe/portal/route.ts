import { getStripe, stripeConfigured } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUserId } from "@/lib/supabase/server";

/** POST /api/stripe/portal → { url }: the Stripe Customer Portal, to manage or cancel (spec 6.2). */
export async function POST(request: Request) {
  if (!stripeConfigured()) return Response.json({ error: "not_configured" }, { status: 503 });
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "no_session" }, { status: 401 });

  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", userId)
    .maybeSingle();
  const customer = profile?.stripe_customer_id as string | null | undefined;
  if (!customer) return Response.json({ error: "no_customer" }, { status: 404 });

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  try {
    const session = await getStripe().billingPortal.sessions.create({ customer, return_url: `${origin}/plans` });
    return Response.json({ url: session.url });
  } catch (error) {
    console.error("portal failed", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "portal_failed" }, { status: 502 });
  }
}
