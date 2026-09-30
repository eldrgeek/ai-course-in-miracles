// ─────────────────────────────────────────────────────────────────────────────
// POST /update-build-request — status transitions on a build_requests row.
//
// §15a: 'requested' -> 'in_progress' -> 'completed' is RIGG'S action (from
// wherever it runs the build), never a button on the admin's own review page.
// The ONE transition this endpoint allows an admin caller to make is
// 'cancelled' (the escape hatch — closes the tracking row, the underlying
// feedback items stay 'queued' and become requestable again). Rigg (or any
// caller presenting a service-role-equivalent trust — in this template, ANY
// authenticated admin, since there's no separate worker credential yet) may
// also advance requested/in_progress/completed; a real deployment should gate
// those three behind a worker-only credential, not the admin JWT. Flagged in
// SOMA-STANDARD-CHECKLIST.md as a scope cut.
// ─────────────────────────────────────────────────────────────────────────────

import { requireAppAdmin } from './lib/appAdmin';
import { AuthError } from './lib/auth';
import { adminFetch, adminJson } from './lib/supabaseAdmin';
import { APP_ID } from './lib/appConfig';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ALLOWED = ['requested', 'in_progress', 'completed', 'cancelled'];

export async function handler(event: any) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    await requireAppAdmin(event.headers?.authorization || event.headers?.Authorization);
    const { id, status, notes } = JSON.parse(event.body || '{}');
    if (!id || !status || !ALLOWED.includes(status)) {
      return json(400, { error: `id and a valid status (${ALLOWED.join('|')}) are required` });
    }

    const patch: Record<string, unknown> = { status, notes: notes ?? null };
    if (status === 'in_progress') patch.started_at = new Date().toISOString();
    if (status === 'completed') patch.completed_at = new Date().toISOString();

    const resp = await adminFetch(`/rest/v1/build_requests?id=eq.${id}&app=eq.${APP_ID}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(patch),
    });
    if (!resp.ok) return json(502, { error: `Update failed (${resp.status})` });

    // Completing a batch cascades its covered feedback rows to 'shipped'
    // (§15a: the cascade happens at completed; the CHANGELOG write waits for
    // the separate 'reviewed' transition — see update-changelog-review.ts).
    if (status === 'completed') {
      const rows = await adminJson<any[]>(`/rest/v1/build_requests?id=eq.${id}&select=feedback_ids`);
      const ids: string[] = rows?.[0]?.feedback_ids || [];
      if (ids.length) {
        await adminFetch(`/rest/v1/feedback?id=in.(${ids.join(',')})`, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ status: 'shipped' }),
        });
      }
    }

    return json(200, { ok: true });
  } catch (err: any) {
    if (err instanceof AuthError) return json(err.status, { error: err.message });
    console.error('update-build-request error:', err);
    return json(500, { error: err?.message || 'Update failed' });
  }
}

function json(statusCode: number, obj: unknown) {
  return { statusCode, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}
