// POST /update-changelog-review — the ONE transition that IS the admin's job:
// 'completed' -> 'reviewed'. §15a's load-bearing correction: the changelog
// write happens HERE, at the reviewed transition, not at completed — so
// unreviewed work never appears in the public "what's new" feed.
import { requireAppAdmin } from './lib/appAdmin';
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
    const admin = await requireAppAdmin(event.headers?.authorization || event.headers?.Authorization);
    const { id } = JSON.parse(event.body || '{}');
    if (!id) return json(400, { error: 'id is required' });

    const resp = await adminFetch(`/rest/v1/build_requests?id=eq.${id}&app=eq.${APP_ID}&status=eq.completed`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ status: 'reviewed', reviewed_at: new Date().toISOString(), reviewed_by: admin.id }),
    });
    if (!resp.ok) return json(502, { error: `Update failed (${resp.status}) — is the request actually completed?` });
    return json(200, { ok: true });
  } catch (err: any) {
    if (err instanceof AuthError) return json(err.status, { error: err.message });
    console.error('update-changelog-review error:', err);
    return json(500, { error: err?.message || 'Review failed' });
  }
}

function json(statusCode: number, obj: unknown) {
  return { statusCode, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}
