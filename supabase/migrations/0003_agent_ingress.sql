-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ soma-app-template — 0003_agent_ingress.sql                               ║
-- ║ SOMA-APP-STANDARD §14a (AI ingress) — how an AI *becomes* an             ║
-- ║ authenticated participant without a human ever copy/pasting a secret.    ║
-- ║ Depends on 0002 (delegations + soma_acts_for). Ported near-verbatim from ║
-- ║ Playmaker's 0029_agent_ingress.sql (the standard's reference             ║
-- ║ implementation, function names pm_* -> soma_* only).                     ║
-- ║                                                                            ║
-- ║ Two tables, both SERVER-ONLY (RLS enabled, NO authenticated policy). The ║
-- ║ raw agent token is NEVER stored — only its sha256. The one place the raw ║
-- ║ token exists at rest is agent_pairings.agent_token_once, nulled the      ║
-- ║ instant poll delivers it (single delivery).                              ║
-- ║                                                                            ║
-- ║ is_ai lives on profiles.is_ai (0001), set at signup-trigger time from    ║
-- ║ auth.users.raw_user_meta_data — createAgentUser() (Admin API, service    ║
-- ║ role) sets that metadata when it creates the participant.                ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

create table if not exists agent_credentials (
  id                uuid primary key default gen_random_uuid(),
  agent_user_id     uuid not null references auth.users(id) on delete cascade,
  principal_user_id uuid not null references auth.users(id) on delete cascade,
  token_hash        text not null,          -- sha256(hex) of the raw soma_agent_ token
  label             text not null,          -- e.g. "Izzy"
  created_at        timestamptz not null default now(),
  last_used_at      timestamptz,
  revoked_at        timestamptz,
  expires_at        timestamptz             -- nullable
);

create unique index if not exists agent_credentials_token_hash_idx on agent_credentials (token_hash);
create index if not exists agent_credentials_principal_idx on agent_credentials (principal_user_id) where revoked_at is null;

alter table agent_credentials enable row level security;
-- NO authenticated/anon policy — server-only. token_hash never reaches the browser.

create table if not exists agent_pairings (
  id                uuid primary key default gen_random_uuid(),
  pairing_code      text not null,          -- short, human-readable, e.g. "SAT-7Q4K"
  device_code_hash  text not null,          -- sha256 of the opaque device_code
  principal_user_id uuid references auth.users(id) on delete cascade,  -- set at approval
  label             text,                   -- set at approval
  status            text not null default 'pending'
                        check (status in ('pending','approved','expired','consumed')),
  agent_user_id     uuid references auth.users(id) on delete cascade,  -- set at approval
  agent_token_once  text,                   -- raw token, delivered once on poll, then nulled
  created_at        timestamptz not null default now(),
  expires_at        timestamptz not null default now() + interval '10 minutes'
);

create unique index if not exists agent_pairings_device_code_idx on agent_pairings (device_code_hash);
create index if not exists agent_pairings_code_idx on agent_pairings (pairing_code);

alter table agent_pairings enable row level security;
-- NO authenticated/anon policy — server-only.

-- ── soma_approve_pairing — atomic approval ─────────────────────────────────
create or replace function soma_approve_pairing(
  p_pairing_id   uuid,
  p_principal    uuid,
  p_agent        uuid,
  p_label        text,
  p_token_hash   text,
  p_token_raw    text
) returns boolean
language plpgsql
security definer
set search_path = public as $$
declare
  v_ok boolean;
begin
  perform 1 from agent_pairings
    where id = p_pairing_id and status = 'pending' and expires_at > now()
    for update;
  if not found then
    return false;
  end if;

  insert into delegations (principal_id, agent_id)
  values (p_principal, p_agent)
  on conflict (principal_id, agent_id) do update set revoked_at = null;

  insert into agent_credentials (agent_user_id, principal_user_id, token_hash, label)
  values (p_agent, p_principal, p_token_hash, p_label);

  update agent_pairings
    set status = 'approved',
        principal_user_id = p_principal,
        agent_user_id = p_agent,
        label = p_label,
        agent_token_once = p_token_raw
    where id = p_pairing_id;

  return true;
end;
$$;

revoke all on function soma_approve_pairing(uuid, uuid, uuid, text, text, text) from public;
revoke all on function soma_approve_pairing(uuid, uuid, uuid, text, text, text) from anon;
revoke all on function soma_approve_pairing(uuid, uuid, uuid, text, text, text) from authenticated;

-- ── soma_consume_pairing_token — single-delivery poll ──────────────────────
create or replace function soma_consume_pairing_token(p_device_code_hash text)
returns table (agent_token text, agent_id uuid)
language plpgsql
security definer
set search_path = public as $$
begin
  -- UPDATE...RETURNING yields POST-update values, so we capture the OLD token
  -- via a FOR UPDATE-locked CTE first; a concurrent second poll blocks on
  -- that lock, then re-reads (token now null) and its guard fails -> empty
  -- set -> 'consumed'. Single delivery holds under races.
  return query
  with target as (
    select ap.id, ap.agent_token_once as tok, ap.agent_user_id as aid
    from agent_pairings ap
    where ap.device_code_hash = p_device_code_hash
      and ap.status = 'approved'
      and ap.agent_token_once is not null
    for update
  ),
  upd as (
    update agent_pairings ap
       set status = 'consumed', agent_token_once = null
      from target
     where ap.id = target.id
    returning ap.id
  )
  select target.tok, target.aid from target;
end;
$$;

revoke all on function soma_consume_pairing_token(text) from public;
revoke all on function soma_consume_pairing_token(text) from anon;
revoke all on function soma_consume_pairing_token(text) from authenticated;
