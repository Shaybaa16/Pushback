import { AuthError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

/**
 * Email-code sign-up and sign-in (spec 7, plan step 9).
 * - "upgrade": the anonymous user adds an email (Supabase sends the "Change email address"
 *   email); verifying the code makes the same user permanent, so the plan stays theirs.
 * - "signin": the email already has an account (G8), or a returning user on /signin.
 *   After verifying, the anonymous user's plans are moved over by /api/claim.
 */
export type CodeMode = "upgrade" | "signin";

export type SendResult =
  | { ok: true; mode: CodeMode; anonToken?: string }
  | { ok: false; message: string };

export type VerifyResult = { ok: true } | { ok: false; message: string };

export type Account = { email: string | null; isAnonymous: boolean } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

/** Plain-language messages for the errors a visitor can hit (spec 10). */
export function authMessage(error: unknown): string {
  const code = error instanceof AuthError ? error.code : undefined;
  switch (code) {
    case "otp_expired":
      return "That code is wrong or has expired. Check it, or send a new one.";
    case "over_email_send_rate_limit":
      return "Too many codes sent. Wait a minute, then try again.";
    case "email_address_invalid":
      return "That email address doesn't look right.";
    case "user_not_found":
      return "There's no account with that email yet. Start with a plan on the home page.";
    default:
      return "Something went wrong. Try again in a moment.";
  }
}

export async function currentAccount(): Promise<Account> {
  const { data } = await createClient().auth.getUser();
  if (!data.user) return null;
  return { email: data.user.email ?? null, isAnonymous: data.user.is_anonymous === true };
}

/** At the paywall: upgrade the anonymous user, or fall back to sign-in if the email is taken. */
export async function sendUpgradeCode(email: string): Promise<SendResult> {
  const supabase = createClient();
  const address = email.trim().toLowerCase();
  const { data: session } = await supabase.auth.getSession();
  const isAnonymous = session.session?.user.is_anonymous === true;

  if (isAnonymous) {
    const { error } = await supabase.auth.updateUser({ email: address });
    if (!error) return { ok: true, mode: "upgrade" };
    if (!(error instanceof AuthError && error.code === "email_exists")) {
      return { ok: false, message: authMessage(error) };
    }
  }
  // The email already has an account: sign in to it, then claim this visitor's plan.
  const anonToken = isAnonymous ? session.session?.access_token : undefined;
  const sent = await sendSignInCode(address);
  return sent.ok ? { ...sent, anonToken } : sent;
}

/** Returning users (/signin), and the paywall's "email already has an account" path. */
export async function sendSignInCode(email: string): Promise<SendResult> {
  const { error } = await createClient().auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: false },
  });
  return error ? { ok: false, message: authMessage(error) } : { ok: true, mode: "signin" };
}

export async function verifyCode(
  email: string,
  code: string,
  mode: CodeMode,
  anonToken?: string,
): Promise<VerifyResult> {
  const { error } = await createClient().auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: code.trim(),
    type: mode === "upgrade" ? "email_change" : "email",
  });
  if (error) return { ok: false, message: authMessage(error) };
  if (mode === "signin" && anonToken) {
    // Best effort: a failed claim leaves the anonymous plan where it was, nothing is lost.
    await fetch("/api/claim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anonToken }),
    }).catch(() => {});
  }
  return { ok: true };
}

export async function signOut(): Promise<void> {
  await createClient().auth.signOut();
}
