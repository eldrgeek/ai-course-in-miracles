// POST /agent-pair-poll (NO auth — the AI polls with its device_code).
// SOMA-APP-STANDARD §14a step 3. The secret agent token is delivered here,
// exactly once, machine-to-machine. Ported from Playmaker's reference impl.
import { findPairingByDeviceHash, markExpired, consumePairingToken, sha256Hex } from './lib/agentIngress';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export async function handler(event: any) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  try {
    const body = JSON.parse(event.body || '{}');
    const deviceCode = String(body.device_code || '').trim();
    if (!deviceCode) return json(400, { error: 'device_code is required' });

    const hash = sha256Hex(deviceCode);
    const pairing = await findPairingByDeviceHash(hash);
    if (!pairing) return json(404, { error: 'Unknown device_code' });

    if (pairing.status === 'pending') {
      if (new Date(pairing.expires_at).getTime() <= Date.now()) {
        await markExpired(pairing.id);
        return json(200, { status: 'expired' });
      }
      return json(200, { status: 'pending' });
    }

    if (pairing.status === 'approved') {
      const consumed = await consumePairingToken(hash);
      if (!consumed) return json(200, { status: 'expired' }); // already consumed or race lost
      return json(200, { status: 'approved', agent_token: consumed.agent_token, agent_id: consumed.agent_id });
    }

    return json(200, { status: pairing.status }); // expired / consumed
  } catch (err: any) {
    console.error('agent-pair-poll error:', err);
    return json(500, { error: err?.message || 'Poll failed' });
  }
}

function json(statusCode: number, obj: unknown) {
  return { statusCode, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}
