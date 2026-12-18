/**
 * Pure billing rules (spec 6.2), unit-tested without Stripe keys.
 */

/** Which subscription statuses keep Pro on. past_due keeps it while Stripe retries the card. */
export function proFromStatus(status: string): boolean {
  return status === "active" || status === "trialing" || status === "past_due";
}

export type SessionCheck = {
  status: string | null;
  payment_status: string;
  client_reference_id: string | null;
};

/**
 * The confirm route (G9): Pro straight away only when the session is complete, paid, and
 * belongs to the user asking.
 */
export function sessionGrantsPro(session: SessionCheck, userId: string): boolean {
  const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
  return session.status === "complete" && paid && session.client_reference_id === userId;
}

/** Where Stripe sends the founder back to: the plan they were on, or the tool (a new plan). */
export function returnPath(planId: string | null | undefined): string {
  return planId && /^[0-9a-f-]{36}$/i.test(planId) ? `/p/${planId}` : "/";
}
