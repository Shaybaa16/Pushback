# Supabase email templates (plan step 9)

**Applied 2026-12-18** with the CLI from `app/supabase/hosted-auth/` (the founder's OK): templates, 6-digit codes, anonymous sign-ins 300/hour, site URL. The Gmail sender was already set up. Kept below for reference.

Supabase dashboard → **Authentication → Emails → Templates**. Both emails show the 6-digit code (`{{ .Token }}`), because the founder types it on the same screen (spec 3.4, G7). No links to click.

Also in **Authentication → Providers → Email**: set the email OTP length to **6**, and keep "Confirm email" on.

## 1. "Change email address": used at the paywall

An anonymous visitor adds their email; this keeps their plan on the same account.

**Subject:** `Your Pushback code: {{ .Token }}`

```html
<h2 style="font-family:system-ui,sans-serif">Your Pushback code</h2>
<p style="font-family:system-ui,sans-serif">Type this code in Pushback to save your plans to {{ .NewEmail }}:</p>
<p style="font-family:ui-monospace,monospace;font-size:28px;font-weight:700;letter-spacing:6px">{{ .Token }}</p>
<p style="font-family:system-ui,sans-serif;color:#666">It expires in 1 hour. If you didn't ask for it, ignore this email.</p>
```

## 2. "Magic link" (also used for email OTP): used by Sign in

Returning users, and the paywall when the email already has an account (G8).

**Subject:** `Your Pushback sign-in code: {{ .Token }}`

```html
<h2 style="font-family:system-ui,sans-serif">Sign in to Pushback</h2>
<p style="font-family:system-ui,sans-serif">Your sign-in code:</p>
<p style="font-family:ui-monospace,monospace;font-size:28px;font-weight:700;letter-spacing:6px">{{ .Token }}</p>
<p style="font-family:system-ui,sans-serif;color:#666">It expires in 1 hour. If you didn't ask for it, ignore this email.</p>
```

## Limits to check (P4)

- **Authentication → Rate Limits:** emails sent per hour. The built-in sender allows only a few an hour, which is enough to demo but not for real use. A custom SMTP (free tiers exist) removes that cap.
- Anonymous sign-ins per hour: raise it to at least 100, because every new visitor creates one.
