import { sessionGrantsPro } from "@/lib/billing";
import { getStripe, idOf, setPro, stripeConfigured } from "@/lib/stripe";
import { currentUserId } from "@/lib/supabase/server";

/**
 * POST /api/stripe/confirm  { sessionId } → { isPro }   (spec 3.5, G9)
 * On return from Checkout: asks Stripe whether this session is paid and belongs to this
 * user, and if so sets Pro at once, without waiting for the webhook.
 */
export async function POST(request: Request) {
  if (!stripeConfigured()) return Response.json({ error: "not_configured" }, { status: 503 });
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "no_session" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { sessionId?: unknown };
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (!sessionGrantsPro(session, userId)) return Response.json({ isPro: false });
    await setPro(userId, true, idOf(session.customer));
    return Response.json({ isPro: true, via: "confirm" });
  } catch (error) {
    console.error("confirm failed", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "confirm_failed" }, { status: 502 });
  }
}
