// POST /agent-pair-start (NO auth — this is the AI's entry point).
// SOMA-APP-STANDARD §14a step 1. Ported from Playmaker's reference impl.
import { insertPairing, makePairingCode, makeDeviceCode, sha256Hex } from './lib/agentIngress';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const HITS = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (HITS.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  HITS.set(ip, arr);
  return arr.length > MAX_PER_WINDOW;
}

export async function handler(event: any) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  try {
    const ip = (event.headers?.['x-nf-client-connection-ip'] || event.headers?.['x-forwarded-for'] || 'unknown')
      .split(',')[0]
      .trim();
    if (rateLimited(ip)) return json(429, { error: 'Too many pairing requests; slow down.' });

    const pairingCode = makePairingCode();
    const deviceCode = makeDeviceCode();
    await insertPairing(pairingCode, sha256Hex(deviceCode));

    return json(200, { pairing_code: pairingCode, device_code: deviceCode, interval: 3, expires_in: 600 });
  } catch (err: any) {
    console.error('agent-pair-start error:', err);
    return json(500, { error: err?.message || 'Pairing start failed' });
  }
}

function json(statusCode: number, obj: unknown) {
  return { statusCode, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}
