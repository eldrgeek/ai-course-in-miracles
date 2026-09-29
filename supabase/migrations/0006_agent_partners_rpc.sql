-- SOMA-APP-STANDARD §14a UI affordance: "Your AI partners" list. agent_credentials
-- has deliberately NO authenticated RLS policy (0003 — server-only, keeps
-- token_hash off the browser entirely). This RPC is the sanctioned read path:
-- security definer, but scoped hard to `where principal_user_id = auth.uid()`
-- and returns only display-safe columns (never token_hash). Used by
-- src/features/agents/AiPartners.tsx instead of a direct table select.

create or replace function list_my_agent_partners()
returns table (
  credential_id uuid,
  agent_id      uuid,
  label         text,
  created_at    timestamptz,
  last_used_at  timestamptz,
  revoked_at    timestamptz
)
language sql
security definer
stable
set search_path = public as $$
  select ac.id, ac.agent_user_id, ac.label, ac.created_at, ac.last_used_at, ac.revoked_at
  from agent_credentials ac
  where ac.principal_user_id = auth.uid()
  order by ac.created_at desc;
$$;

revoke all on function list_my_agent_partners() from public;
grant execute on function list_my_agent_partners() to authenticated;
