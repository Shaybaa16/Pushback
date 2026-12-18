# Hosted Auth settings (applied 2026-12-18)

The only Auth settings pushed to the hosted project: the site URL, the redirect allow-list,
the anonymous sign-in cap (300 an hour, was 30), 6-digit email codes (was 8), and the two
email templates (`email_change` for the paywall upgrade, `magic_link` for Sign in).

Preview, then push, from `app/`:

```sh
npx supabase config diff --workdir supabase/hosted-auth --remote=odrkqppforucgilbvmfc
npx supabase config push --workdir supabase/hosted-auth --remote=odrkqppforucgilbvmfc
```

Only declared properties are written. **Never `config push` the main `supabase/config.jsonc`:**
it holds local-stack defaults and would switch anonymous sign-ins off on production.
