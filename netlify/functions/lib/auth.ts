// ─────────────────────────────────────────────────────────────────────────────
// Auth gate for Functions. Verifies the caller is a signed-in Supabase user
// (human) OR a resolved §14a agent token, and returns a uniform AuthedUser.
// Ported from Playmaker's netlify/functions/lib/auth.ts, generalized (token
// prefix soma_agent_ instead of pmk_agent_).
// ─────────────────────────────────────────────────────────────────────────────

import { resolveAgentToken, touchLastUsed } from './agentIngress';
import { mintAgentSession } from './agentJwt';

export interface AuthedUser {
  id: string;
  email: string | null;
  token: string;
  /** §14a: set ONLY for agent callers — the principal the agent acts for. */
  actingFor?: string;
  viaCredential?: string;
}

const AGENT_TOKEN_PREFIX = 'soma_agent_';

export async function requireUser(authHeader: string | undefined): Promise<AuthedUser> {
  const token = (authHeader ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token) throw new AuthError('Missing Authorization bearer token');

  if (token.startsWith(AGENT_TOKEN_PREFIX)) {
    const cred = await resolveAgentToken(token);
    if (!cred) throw new AuthError('Invalid or revoked agent token');
    let agentJwt: string;
    try {
      agentJwt = mintAgentSession(cred.agent_user_id);
    } catch (err: any) {
      throw new AuthError(err?.message || 'Agent session mint failed', 500);
    }
    void touchLastUsed(cred.id);
    return {
      id: cred.agent_user_id,
      email: null,
      token: agentJwt,
      actingFor: cred.principal_user_id,
      viaCredential: cred.id,
    };
  }

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new AuthError('Server missing Supabase config', 500);

  const resp = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anon, Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) throw new AuthError('Invalid or expired session');

  const user: any = await resp.json();
  if (!user?.id) throw new AuthError('Invalid session');
  return { id: user.id, email: user.email ?? null, token };
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}
