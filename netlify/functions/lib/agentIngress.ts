// ─────────────────────────────────────────────────────────────────────────────
// agentIngress.ts — service-role helpers for the §14a pairing handshake and
// agent-credential resolution. Generalized from Playmaker's
// netlify/functions/lib/agentIngress.ts (the standard's reference
// implementation) — table names and the `soma_agent_` token prefix are the
// only things renamed away from Playmaker's `pmk_*` scheme; the shape and the
// security invariants (hash-only storage, single-delivery token, atomic RPC
// approval) are unchanged.
// ─────────────────────────────────────────────────────────────────────────────

import { randomBytes } from 'node:crypto';
import { adminFetch, adminJson } from './supabaseAdmin';
import { sha256Hex } from './agentJwt';
import { APP_ID } from './appConfig';

export { sha256Hex };

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no ambiguous I L O U

function crockford(nBytes: number): string {
  const buf = randomBytes(nBytes);
  let out = '';
  for (const b of buf) out += CROCKFORD[b % 32];
  return out;
}

/** e.g. "SAT-7Q4K" — human-readable pairing code the human types. */
export function makePairingCode(): string {
  return `SAT-${crockford(4)}`;
}

/** Opaque device code the AI holds and polls with (never shown to the human). */
export function makeDeviceCode(): string {
  return `soma_dev_${randomBytes(24).toString('base64url')}`;
}

/** The agent bearer token. `soma_agent_` prefix is what the auth seam matches. */
export function makeAgentToken(): string {
  return `soma_agent_${randomBytes(32).toString('base64url')}`;
}

// ── pairing lifecycle (service role) ──────────────────────────────────────────

export async function insertPairing(pairingCode: string, deviceCodeHash: string): Promise<void> {
  await adminJson(`/rest/v1/agent_pairings`, {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ pairing_code: pairingCode, device_code_hash: deviceCodeHash }),
  });
}

export interface PairingRow {
  id: string;
  pairing_code: string;
  status: string;
  principal_user_id: string | null;
  agent_user_id: string | null;
  expires_at: string;
}

export async function findPendingPairingByCode(code: string): Promise<PairingRow | null> {
  const rows: PairingRow[] = await adminJson(
    `/rest/v1/agent_pairings?pairing_code=eq.${encodeURIComponent(code)}` +
      `&status=eq.pending&select=id,pairing_code,status,principal_user_id,agent_user_id,expires_at&limit=1`,
  );
  return rows?.[0] ?? null;
}

export async function findPairingByDeviceHash(hash: string): Promise<PairingRow | null> {
  const rows: PairingRow[] = await adminJson(
    `/rest/v1/agent_pairings?device_code_hash=eq.${encodeURIComponent(hash)}` +
      `&select=id,pairing_code,status,principal_user_id,agent_user_id,expires_at&limit=1`,
  );
  return rows?.[0] ?? null;
}

export async function markExpired(id: string): Promise<void> {
  await adminJson(`/rest/v1/agent_pairings?id=eq.${id}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ status: 'expired' }),
  });
}

// ── auth-user creation (Admin API) ────────────────────────────────────────────

/** Create the is_ai participant: a real auth.users row, flagged is_ai, no password. */
export async function createAgentUser(label: string): Promise<string> {
  const email = `agent+${randomBytes(8).toString('hex')}@agents.${APP_ID}.local`;
  const created = await adminJson<any>(`/auth/v1/admin/users`, {
    method: 'POST',
    body: JSON.stringify({
      email,
      email_confirm: true,
      user_metadata: { is_ai: true, display_name: label, agent_label: label },
    }),
  });
  const id = created?.id || created?.user?.id;
  if (!id) throw new Error('agent ingress: Admin API did not return a user id');
  return id;
}

export async function deleteAgentUser(userId: string): Promise<void> {
  await adminFetch(`/auth/v1/admin/users/${userId}`, { method: 'DELETE' }).catch(() => {});
}

// ── approval + consumption (atomic RPCs, see 0003_agent_ingress.sql) ──────────

export async function approvePairing(args: {
  pairingId: string;
  principalId: string;
  agentId: string;
  label: string;
  tokenHash: string;
  tokenRaw: string;
}): Promise<boolean> {
  const ok = await adminJson(`/rest/v1/rpc/soma_approve_pairing`, {
    method: 'POST',
    body: JSON.stringify({
      p_pairing_id: args.pairingId,
      p_principal: args.principalId,
      p_agent: args.agentId,
      p_label: args.label,
      p_token_hash: args.tokenHash,
      p_token_raw: args.tokenRaw,
    }),
  });
  return ok === true;
}

export async function consumePairingToken(
  deviceCodeHash: string,
): Promise<{ agent_token: string; agent_id: string } | null> {
  const rows: Array<{ agent_token: string; agent_id: string }> = await adminJson(
    `/rest/v1/rpc/soma_consume_pairing_token`,
    { method: 'POST', body: JSON.stringify({ p_device_code_hash: deviceCodeHash }) },
  );
  return rows?.[0] ?? null;
}

// ── agent-credential resolution (the auth-seam branch calls this) ─────────────

export interface AgentCredential {
  id: string;
  agent_user_id: string;
  principal_user_id: string;
  revoked_at: string | null;
  expires_at: string | null;
}

export async function resolveAgentToken(rawToken: string): Promise<AgentCredential | null> {
  const hash = sha256Hex(rawToken);
  const rows: AgentCredential[] = await adminJson(
    `/rest/v1/agent_credentials?token_hash=eq.${hash}` +
      `&select=id,agent_user_id,principal_user_id,revoked_at,expires_at&limit=1`,
  );
  const cred = rows?.[0];
  if (!cred) return null;
  if (cred.revoked_at) return null;
  if (cred.expires_at && new Date(cred.expires_at).getTime() <= Date.now()) return null;
  return cred;
}

export async function touchLastUsed(credentialId: string): Promise<void> {
  await adminFetch(`/rest/v1/agent_credentials?id=eq.${credentialId}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ last_used_at: new Date().toISOString() }),
  }).catch(() => {});
}

/** Write a §14 audit row for an OBO action (service role; never throws). */
export async function writeAgentAction(args: {
  agentId: string;
  principalId: string;
  action: string;
  resourceId?: string | null;
  result?: 'success' | 'error';
  detail?: string | null;
}): Promise<void> {
  try {
    await adminFetch(`/rest/v1/agent_actions`, {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        agent_id: args.agentId,
        principal_id: args.principalId,
        action: args.action,
        resource_id: args.resourceId ?? null,
        result: args.result ?? 'success',
        detail: args.detail ?? null,
      }),
    });
  } catch (err) {
    console.error('agent ingress: audit write failed (action already happened):', err);
  }
}
