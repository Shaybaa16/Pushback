-- Pushback: first schema (spec 5). Paste into Supabase -> SQL Editor -> Run (plan section 2, step 5).
-- Safe to run once on an empty project. Every table has row-level security; users can only
-- read their own rows, and every write happens on the server with the service role.

-- 1. Profiles: one per auth user, made by a trigger.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  is_pro boolean not null default false,
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- An anonymous user who adds an email at the paywall (spec 7) keeps the same id; copy the email over.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- 2. Plans: draft_* holds an edit the paywall blocked (spec 3.4).
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  draft_offer text,
  draft_channel text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index plans_user_id_idx on public.plans (user_id, updated_at desc);

-- 3. Versions: one row per critique. pending -> done | failed (G19).
create table public.versions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  n integer not null check (n >= 1),
  offer_text text not null,
  channel_text text not null,
  is_example boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  critique jsonb,
  score_icp smallint check (score_icp between 0 and 10),
  score_channel smallint check (score_channel between 0 and 10),
  score_offer smallint check (score_offer between 0 and 10),
  model text,
  guide_version text,
  ms_to_first_token integer,
  created_at timestamptz not null default now(),
  unique (plan_id, n)
);

-- 4. Usage events for rate limits (step 13). IPs are stored only as a salted hash.
create table public.usage_events (
  id bigint generated always as identity primary key,
  ip_hash text,
  user_id uuid references auth.users (id) on delete set null,
  kind text not null,
  created_at timestamptz not null default now()
);
create index usage_events_user_idx on public.usage_events (user_id, created_at desc);
create index usage_events_ip_idx on public.usage_events (ip_hash, created_at desc);

-- 5. Row-level security: read your own rows; no client writes at all.
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.versions enable row level security;
alter table public.usage_events enable row level security;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "Read own plans" on public.plans
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Read versions of own plans" on public.versions
  for select to authenticated using (
    exists (select 1 from public.plans p where p.id = plan_id and p.user_id = (select auth.uid()))
  );
-- usage_events: no policies, so only the service role can touch it.

-- 6. Explicit grants (newer Supabase projects don't expose new tables to the API by default).
revoke all on public.profiles, public.plans, public.versions, public.usage_events from anon, authenticated;
grant select on public.profiles, public.plans, public.versions to authenticated;
grant all on public.profiles, public.plans, public.versions, public.usage_events to service_role;
