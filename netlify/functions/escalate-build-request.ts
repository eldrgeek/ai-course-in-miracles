// POST /escalate-build-request — "Notify Rigg again" (§15a: stale means
// re-notify first, cancel last). Also called by the scheduled sweep
// (check-stale-build-requests.ts) — same function, admin-gated call site vs.
// unauthenticated cron call site.
import { requireAppAdmin } from './lib/appAdmin';
import { AuthError } from './lib/auth';
import { adminFetch, adminJson } from './lib/supabaseAdmin';
import { notifyBoard } from './lib/boardCard';
import { APP_ID, APP_NAME } from './lib/appConfig';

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

    const rows = await adminJson<any[]>(`/rest/v1/build_requests?id=eq.${id}&app=eq.${APP_ID}&select=*`);
    const req = rows?.[0];
    if (!req) return json(404, { error: 'Request not found' });

    const subject = `[BOARD] ${APP_ID} build queue: re-notify (${req.item_count} item${req.item_count === 1 ? '' : 's'})`;
    const result = await notifyBoard(
      subject,
      `App: ${APP_NAME} (${APP_ID})\nAddressed to: Rigg\nRequest id: ${req.id}\nStill waiting since ${req.requested_at}.`,
    );

    await adminFetch(`/rest/v1/build_requests?id=eq.${id}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ last_escalated_at: new Date().toISOString() }),
    });

    return json(200, { ok: true, notified: result.sent });
  } catch (err: any) {
    if (err instanceof AuthError) return json(err.status, { error: err.message });
    console.error('escalate-build-request error:', err);
    return json(500, { error: err?.message || 'Escalate failed' });
  }
}

function json(statusCode: number, obj: unknown) {
  return { statusCode, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}
