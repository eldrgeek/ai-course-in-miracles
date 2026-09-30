// ─────────────────────────────────────────────────────────────────────────────
// agentJwt.ts — mint a short-lived Supabase-compatible session JWT for an
// is_ai participant, and hash agent tokens. SOMA-APP-STANDARD §14a auth seam.
// Ported near-verbatim from Playmaker's netlify/functions/lib/agentJwt.ts
// (the standard's §14a reference implementation) — dependency-free HS256
// (node:crypto only, no jsonwebtoken/jose) so this function has zero extra
// runtime deps.
//
// The minted JWT is signed with SUPABASE_JWT_SECRET — the same legacy JWT
// secret Supabase Auth uses for human sessions — so it verifies at
// /auth/v1/user and PostgREST accepts it, setting auth.uid() to the agent's
// user id. From there §14's RLS OR-clause on `delegations` grants exactly the
// principal's reach, zero per-table special-casing.
// ─────────────────────────────────────────────────────────────────────────────

import { createHmac, createHash } from 'node:crypto';
import { APP_ID } from './appConfig';

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

/** Sign a Supabase-shaped session JWT for `agentUserId`, ≤5 min TTL per §14a. */
export function mintAgentSession(agentUserId: string, opts?: { ttlSeconds?: number }): string {
  const secret = process.env.SUPABASE_JWT_SECRET;
  if (!secret) {
    throw new Error(
      'agent auth seam: SUPABASE_JWT_SECRET is not set — cannot mint an agent session. ' +
        'DEPLOY GATE: add SUPABASE_JWT_SECRET (+ SUPABASE_SERVICE_ROLE_KEY) to Netlify env.',
    );
  }
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const now = Math.floor(Date.now() / 1000);
  const ttl = opts?.ttlSeconds ?? 300;

  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: agentUserId,
    role: 'authenticated',
    aud: 'authenticated',
    iss: url ? `${url}/auth/v1` : `${APP_ID}-agent-seam`,
    iat: now,
    exp: now + ttl,
    app_metadata: { provider: 'soma_agent', agent: true },
  };

  const signingInput = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const signature = createHmac('sha256', secret).update(signingInput).digest('base64url');
  return `${signingInput}.${signature}`;
}
