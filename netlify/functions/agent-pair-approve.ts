// POST /agent-pair-approve (REQUIRES a human user). SOMA-APP-STANDARD §14a
// step 2. Ported from Playmaker's reference impl, generalized.
import { requireUser, AuthError } from './lib/auth';
import {
  findPendingPairingByCode,
  createAgentUser,
  deleteAgentUser,
  approvePairing,
  makeAgentToken,
  sha256Hex,
} from './lib/agentIngress';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export async function handler(event: any) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  try {
    const user = await requireUser(event.headers?.authorization || event.headers?.Authorization);
    if (user.actingFor) {
      return json(403, { error: 'An AI cannot approve a pairing; a human must confirm it.' });
    }

    const body = JSON.parse(event.body || '{}');
    const pairingCode = String(body.pairing_code || '').trim().toUpperCase();
    const label = String(body.label || '').trim().slice(0, 60) || 'AI partner';
    if (!pairingCode) return json(400, { error: 'pairing_code is required' });

    const pairing = await findPendingPairingByCode(pairingCode);
    if (!pairing) return json(404, { error: 'No pending pairing for that code (it may have expired).' });
    if (new Date(pairing.expires_at).getTime() <= Date.now()) {
      return json(410, { error: 'That pairing code has expired. Ask the AI to start a new pairing.' });
    }

    const agentId = await createAgentUser(label);
    const rawToken = makeAgentToken();

    let approved = false;
    try {
      approved = await approvePairing({
        pairingId: pairing.id,
        principalId: user.id,
        agentId,
        label,
        tokenHash: sha256Hex(rawToken),
        tokenRaw: rawToken,
      });
    } catch (err) {
      await deleteAgentUser(agentId);
      throw err;
    }

    if (!approved) {
      await deleteAgentUser(agentId);
      return json(409, { error: 'That pairing was already approved or has expired.' });
    }

    return json(200, { ok: true, label });
  } catch (err: any) {
    if (err instanceof AuthError) return json(err.status, { error: err.message });
    console.error('agent-pair-approve error:', err);
    return json(500, { error: err?.message || 'Pairing approval failed' });
  }
}

function json(statusCode: number, obj: unknown) {
  return { statusCode, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}
