-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ soma-app-template — 0001_profiles.sql                                    ║
-- ║ Minimal per-app profile row. is_ai flags a §14a-provisioned AI            ║
-- ║ participant (UX affordance only, per §14: zero functional distinction    ║
-- ║ downstream except the copy that calls it "agent"). is_admin is the       ║
-- ║ authoritative half of the two-tier admin check in                        ║
-- ║ netlify/functions/lib/appAdmin.ts (the other half is the ADMIN_EMAILS    ║
-- ║ env fallback for first boot, before anyone has a profiles row).          ║
-- ║                                                                            ║
-- ║ NOTE: if you point this app at the SHARED SOMA identity project instead  ║
-- ║ of a fresh one (the template's out-of-the-box default — see              ║
-- ║ src/lib/somaAuthConfig.ts), this table does NOT exist there yet and      ║
-- ║ every admin/delegation/agent-ingress affordance runs in stub mode until  ║
-- ║ you provision your own project and apply these migrations. See           ║
-- ║ SOMA-STANDARD-CHECKLIST.md.                                              ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  is_admin   boolean not null default false,
  is_ai      boolean not null default false,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy profiles_select_self on profiles for select
  using (id = auth.uid());

create policy profiles_update_self on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Auto-create a profiles row on signup so is_admin/is_ai always resolve
-- (rather than every admin check needing a "row may not exist yet" branch).
-- Skips nothing special for is_ai here — §14a's createAgentUser() (Admin API,
-- service role) inserts its own row directly and is unaffected by this
-- trigger running for it too (on conflict do nothing keeps it idempotent).
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, is_ai)
  values (new.id, new.email, coalesce((new.raw_user_meta_data->>'is_ai')::boolean, false))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- is_app_admin() RPC — the same fact appAdmin.ts's authoritative tier reads,
-- exposed as an RPC so RLS policies elsewhere in a forked app can reuse it
-- without a subquery. app_id argument accepted for signature parity with the
-- SOMA-APP-STANDARD's `is_app_admin('appname')` convention even though this
-- template's profiles table is single-app (no cross-app admin distinction).
create or replace function is_app_admin(app_id text default null) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;
