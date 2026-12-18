import { returnPath } from "@/lib/billing";
import { getStripe, setPro, stripeConfigured } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/stripe/checkout  { planId? } → { url }   (spec 6.2)
 * Needs a permanent account (email before payment, G13). Subscription mode, the Supabase
 * user id as client_reference_id, and a return to the plan the founder was on.
 */
export async function POST(request: Request) {
  if (!stripeConfigured()) return Response.json({ error: "not_configured" }, { status: 503 });

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return Response.json({ error: "no_session" }, { status: 401 });
  if (user.is_anonymous || !user.email) return Response.json({ error: "account_needed" }, { status: 403 });

  const body = (await request.json().catch(() => ({}))) as { planId?: unknown };
  const back = returnPath(typeof body.planId === "string" ? body.planId : null);
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  const db = createAdminClient();
  const { data: profile } = await db
    .from("profiles")
    .select("is_pro, stripe_customer_id")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.is_pro) return Response.json({ error: "already_pro" }, { status: 409 });

  try {
    const stripe = getStripe();
    let customerId = (profile?.stripe_customer_id as string | null) ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email, metadata: { user_id: user.id } });
      customerId = customer.id;
      await setPro(user.id, false, customerId);
    }
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
      success_url: `${origin}${back}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${back}?checkout=cancel`,
      allow_promotion_codes: false,
      // The paywall promises $19/month: keep Checkout in USD instead of the visitor's currency.
      adaptive_pricing: { enabled: false },
    });
    if (!session.url) throw new Error("no checkout url");
    return Response.json({ url: session.url });
  } catch (error) {
    console.error("checkout failed", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "checkout_failed" }, { status: 502 });
  }
}
