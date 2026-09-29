// ─────────────────────────────────────────────────────────────────────────────
// POST /notify-build-queue — the admin's "Start build" trigger.
// SOMA-APP-STANDARD §15a. Does NOT organize or dispatch work itself — files a
// board-card notification addressed to Rigg and a `build_requests` tracking
// row. Dedupe is ITEM-level, not app-level (the §15a-corrected lesson): only
// queued feedback not already covered by an open request's feedback_ids gets
// a new request; multiple requests can be open concurrently.
// ─────────────────────────────────────────────────────────────────────────────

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

    const [allQueued, openRequests] = await Promise.all([
      adminJson<any[]>(
        `/rest/v1/feedback?app=eq.${APP_ID}&status=eq.queued&order=created_at.asc&select=id,text,area,page,name,email,created_at`,
      ),
      adminJson<any[]>(
        `/rest/v1/build_requests?app=eq.${APP_ID}&status=in.(requested,in_progress)&order=requested_at.desc`,
      ),
    ]);

    const coveredIds = new Set<string>((openRequests || []).flatMap((r: any) => r.feedback_ids || []));
    const items = (allQueued || []).filter((it) => !coveredIds.has(it.id));

    if (items.length === 0) {
      if ((openRequests || []).length > 0) {
        return json(200, { ok: true, alreadyOpen: true, count: openRequests[0].item_count, request: openRequests[0] });
      }
      return json(200, { ok: true, count: 0, alreadyOpen: false });
    }

    const created = await adminJson<any[]>(`/rest/v1/build_requests`, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        app: APP_ID,
        requested_by: null, // set from the caller's id if you want per-admin attribution
        feedback_ids: items.map((i) => i.id),
        item_count: items.length,
        status: 'requested',
      }),
    });
    const request = created?.[0];

    const subject = `[BOARD] ${APP_ID} build queue: ${items.length} item${items.length === 1 ? '' : 's'} ready`;
    const lines = [
      `App: ${APP_NAME} (${APP_ID})`,
      `Addressed to: Rigg`,
      `Request id: ${request?.id}`,
      '',
      ...items.map((i) => `- ${i.text}${i.area ? ` [${i.area}]` : ''}`),
    ];
    const mailResult = await notifyBoard(subject, lines.join('\n'));

    return json(200, { ok: true, count: items.length, alreadyOpen: false, request, notified: mailResult.sent });
  } catch (err: any) {
    if (err instanceof AuthError) return json(err.status, { error: err.message });
    console.error('notify-build-queue error:', err);
    return json(500, { error: err?.message || 'Notify failed' });
  }
}

function json(statusCode: number, obj: unknown) {
  return { statusCode, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}
