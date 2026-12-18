import type Stripe from "stripe";
import { getStripe, idOf, setPro, syncSubscription } from "@/lib/stripe";

/**
 * POST /api/stripe/webhook   (spec 6.2) — the source of truth for Pro over time.
 * checkout.session.completed → Pro on; customer.subscription.updated → Pro follows the
 * status; customer.subscription.deleted → Pro off. The signature is always checked.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return Response.json({ error: "not_configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return Response.json({ error: "bad_signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
        if (session.client_reference_id && paid) {
          await setPro(session.client_reference_id, true, idOf(session.customer));
        }
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(event.data.object);
        break;
      default:
        break; // Other events are acknowledged and ignored.
    }
  } catch (error) {
    console.error("webhook handling failed", event.type, error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "handler_failed" }, { status: 500 }); // Stripe retries.
  }
  return Response.json({ received: true });
}
