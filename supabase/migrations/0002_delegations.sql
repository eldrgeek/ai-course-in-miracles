-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ soma-app-template — 0002_delegations.sql                                 ║
-- ║ SOMA-APP-STANDARD §14 — any user (human or AI) can act on behalf of any  ║
-- ║ other user they hold an unrevoked delegation from. Ported from           ║
-- ║ Playmaker's 0028_delegations.sql (the standard's reference               ║
-- ║ implementation), trimmed to this template's generic schema (no Studio/   ║
-- ║ tenancy concept — a forked app should wire soma_acts_for() into ITS OWN  ║
-- ║ domain tables' RLS the same additive way Playmaker wires pm_acts_for     ║
-- ║ into plays/characters/scenes).                                           ║
-- ║                                                                            ║
-- ║ Deliberately NOT `security definer` (Playmaker's header note #3): a      ║
-- ║ verified production bug in Supabase means a SECURITY DEFINER helper      ║
-- ║ called from an INSERT/UPDATE/DELETE `using`/`with check` clause loses    ║
-- ║ `request.jwt.*`, so auth.uid() returns NULL there and the check always   ║
-- ║ fails. Keeping this `stable` (not definer) means it runs in the caller's ║
-- ║ own session and works from write-policy clauses too.                     ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

create table if not exists delegations (
  id           uuid primary key default gen_random_uuid(),
  principal_id uuid not null references auth.users(id) on delete cascade,
  agent_id     uuid not null references auth.users(id) on delete cascade,
  scope        text,          -- nullable, deferred per §14
  created_at   timestamptz not null default now(),
  revoked_at   timestamptz,
  check (principal_id <> agent_id),
  unique (principal_id, agent_id)
);

create index if not exists delegations_principal_idx on delegations (principal_id) where revoked_at is null;
create index if not exists delegations_agent_idx     on delegations (agent_id) where revoked_at is null;

alter table delegations enable row level security;

create policy delegations_select on delegations for select
  using (principal_id = auth.uid() or agent_id = auth.uid());

-- Only the principal manages their own delegations directly. Agent-creation
-- during §14a pairing goes through the service-role key (agent-pair-approve.ts)
-- and bypasses RLS entirely — this policy only governs client-direct
-- delegation management (human-delegates-to-human, or self-revoke).
create policy delegations_principal_manage on delegations for all
  using (principal_id = auth.uid())
  with check (principal_id = auth.uid());

-- ── agent_actions — the §14 audit trail ────────────────────────────────────

create table if not exists agent_actions (
  id           uuid primary key default gen_random_uuid(),
  agent_id     uuid not null references auth.users(id) on delete cascade,
  principal_id uuid not null references auth.users(id) on delete cascade,
  action       text not null,
  resource_id  uuid,
  result       text not null default 'success' check (result in ('success', 'error')),
  detail       text,
  created_at   timestamptz not null default now()
);

create index if not exists agent_actions_principal_idx on agent_actions (principal_id, created_at desc);
create index if not exists agent_actions_agent_idx     on agent_actions (agent_id, created_at desc);

alter table agent_actions enable row level security;

create policy agent_actions_select on agent_actions for select
  using (principal_id = auth.uid() or agent_id = auth.uid());

create policy agent_actions_agent_insert on agent_actions for insert
  with check (
    agent_id = auth.uid()
    and exists (
      select 1 from delegations d
      where d.agent_id = auth.uid()
        and d.principal_id = agent_actions.principal_id
        and d.revoked_at is null
    )
  );

-- ── soma_acts_for(target) — the OBO predicate ──────────────────────────────
-- TRUE if the caller IS target, or holds an unrevoked delegation to act for
-- target. Wire this additively into your own domain tables' RLS the same way
-- Playmaker wires pm_acts_for into is_member/studio_role/can_view_play/
-- can_edit_play and the plays/characters/scenes/notes write policies
-- (supabase/migrations/0028_delegations.sql in ~/Projects/playmaker) — every
-- branch is an OR added to an existing predicate, so a caller who already
-- had access keeps exactly that access; a caller newly passing only because
-- of soma_acts_for is, by construction, acting for someone who already had it.

create or replace function soma_acts_for(target uuid) returns boolean
language sql stable
set search_path = public as $$
  select auth.uid() = target
      or exists (
           select 1 from delegations d
           where d.principal_id = target
             and d.agent_id = auth.uid()
             and d.revoked_at is null
         );
$$;
