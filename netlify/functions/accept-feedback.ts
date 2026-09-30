// POST /accept-feedback — admin action, §15's review-queue "Accept" (a
// non-admin submission moving to the build queue on an admin's say-so).
import { requireAppAdmin, } from './lib/appAdmin';
import { AuthError } from './lib/auth';
import { adminFetch } from './lib/supabaseAdmin';
import { APP_ID } from './lib/appConfig';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export async function handler(event: any) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    await requireAppAdmin(event.headers?.authorization || event.headers?.Authorization);
    const { id } = JSON.parse(event.body || '{}');
    if (!id) return json(400, { error: 'id is required' });

    const resp = await adminFetch(`/rest/v1/feedback?id=eq.${id}&app=eq.${APP_ID}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ status: 'queued' }),
    });
    if (!resp.ok) return json(502, { error: `Update failed (${resp.status})` });
    return json(200, { ok: true });
  } catch (err: any) {
    if (err instanceof AuthError) return json(err.status, { error: err.message });
    console.error('accept-feedback error:', err);
    return json(500, { error: err?.message || 'Accept failed' });
  }
}

function json(statusCode: number, obj: unknown) {
  return { statusCode, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}
