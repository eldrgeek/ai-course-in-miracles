// Scheduled function (see netlify.toml's `[functions.check-stale-build-requests]`
// schedule) — §15a's automatic escalation sweep: re-notify Rigg for any
// request stuck in requested/in_progress past STALE_MS, capped to once per
// staleness-window (last_escalated_at) so it never spams.
import { adminJson, adminFetch } from './lib/supabaseAdmin';
import { notifyBoard } from './lib/boardCard';
import { APP_ID, APP_NAME } from './lib/appConfig';

const STALE_MS = 2 * 60 * 60 * 1000; // 2 hours — the §15a reference threshold

export async function handler() {
  try {
    const open = await adminJson<any[]>(
      `/rest/v1/build_requests?app=eq.${APP_ID}&status=in.(requested,in_progress)&select=*`,
    );
    const now = Date.now();
    let escalated = 0;

    for (const req of open || []) {
      const requestedAt = new Date(req.requested_at).getTime();
      const lastEsc = req.last_escalated_at ? new Date(req.last_escalated_at).getTime() : requestedAt;
      const staleSinceRequest = now - requestedAt > STALE_MS;
      const dueForReEscalation = now - lastEsc > STALE_MS;
      if (!staleSinceRequest || !dueForReEscalation) continue;

      await notifyBoard(
        `[BOARD] ${APP_ID} build queue: stale request auto-escalation`,
        `App: ${APP_NAME} (${APP_ID})\nAddressed to: Rigg\nRequest id: ${req.id}\nOpen since ${req.requested_at}, still not picked up.`,
      );
      await adminFetch(`/rest/v1/build_requests?id=eq.${req.id}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ last_escalated_at: new Date().toISOString() }),
      });
      escalated++;
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true, checked: (open || []).length, escalated }) };
  } catch (err: any) {
    console.error('check-stale-build-requests error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: err?.message || 'Sweep failed' }) };
  }
}
