import "server-only";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { proFromStatus } from "@/lib/billing";

/**
 * Stripe (spec 6.2), test mode. Server only. The price id comes from STRIPE_PRICE_ID, so the
 * price can change without code (spec 13).
 */
let client: Stripe | null = null;

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID);
}

export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

/** Sets Pro on a user and remembers their Stripe customer. */
export async function setPro(userId: string, isPro: boolean, customerId?: string | null): Promise<void> {
  const update: { is_pro: boolean; stripe_customer_id?: string } = { is_pro: isPro };
  if (customerId) update.stripe_customer_id = customerId;
  const { error } = await createAdminClient().from("profiles").update(update).eq("id", userId);
  if (error) throw error;
}

/** Pro follows the subscription over time (the webhook is the source of truth, spec 6.2). */
export async function syncSubscription(subscription: Stripe.Subscription): Promise<void> {
  const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const { error } = await createAdminClient()
    .from("profiles")
    .update({ is_pro: proFromStatus(subscription.status) })
    .eq("stripe_customer_id", customerId);
  if (error) throw error;
}

export function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}
