// ─────────────────────────────────────────────────────────────────────────────
// POST /submit-feedback-widget — the soma-feedback widget's own backend
// (SOMA-APP-STANDARD §8 v3 clarify/build-intent flow + §15 privilege routing).
//
// Per §15's gotcha: an app with its own auth model runs its OWN clarity +
// admin check here rather than routing through the shared VPS
// soma-feedback-svc, so accepted items land in THIS app's `feedback` table
// (and, for admins, `build_requests`) instead of only ever reaching a generic
// board-card email nobody's app UI reads.
//
// Routing (§15):
//   1. classify() — clarify -> ask, loop. accepted -> continue.
//   2. Resolve identity via the widget's own Authorization header (set by
//      window.somaFeedbackAuthHeader, src/lib/somaFeedbackAuth.ts) and check
//      isAppAdmin().
//   3. Admin -> feedback.status='queued' (build queue). Non-admin ->
//      feedback.status='new' (review queue). Never a client-supplied flag.
// ─────────────────────────────────────────────────────────────────────────────

import { adminJson } from './lib/supabaseAdmin';
import { requireUser } from './lib/auth';
import { isAppAdmin } from './lib/appAdmin';
import { classify, type ConversationTurn } from './lib/clarity';
import { APP_ID } from './lib/appConfig';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface Body {
  site?: string;
  page?: string;
  url?: string;
  area?: string;
  text?: string;
  name?: string;
  email?: string;
  elementHint?: string;
  hp?: string; // honeypot
  conversation?: ConversationTurn[];
}

export async function handler(event: any) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  try {
    const body: Body = JSON.parse(event.body || '{}');

    // Honeypot: a filled hidden field means a bot, not a human — reply
    // 'accepted' without writing anything, so the bot doesn't learn to retry.
    if (body.hp) return json(200, { status: 'accepted', filedAt: new Date().toISOString(), build: false });

    const text = String(body.text || '').trim();
    if (!text) return json(400, { error: 'text is required' });

    const conversation = Array.isArray(body.conversation) ? body.conversation : [];
    const result = classify(text, conversation);

    if (result.status === 'clarify') {
      return json(200, { status: 'clarify', question: result.question });
    }

    // ── accepted: resolve identity + privilege, then route ──────────────────
    const authHeader = event.headers?.authorization || event.headers?.Authorization;
    let isAdmin = false;
    let submitterName = body.name || null;
    let submitterEmail = body.email || null;
    if (authHeader) {
      try {
        const user = await requireUser(authHeader);
        isAdmin = await isAppAdmin(user);
        submitterEmail = submitterEmail || user.email;
      } catch {
        // Bad/expired token on an "accepted" feedback submit is not fatal —
        // fall through as an anonymous, non-admin submission.
      }
    }

    const row = await adminJson<any[]>(`/rest/v1/feedback`, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        app: APP_ID,
        text,
        page: body.page || null,
        area: body.area || null,
        name: submitterName,
        email: submitterEmail,
        element_hint: body.elementHint || null,
        url: body.url || null,
        is_admin: isAdmin,
        status: isAdmin ? 'queued' : 'new',
        source: 'widget',
      }),
    });

    const filedAt = row?.[0]?.created_at || new Date().toISOString();
    return json(200, { status: 'accepted', filedAt, build: isAdmin });
  } catch (err: any) {
    console.error('submit-feedback-widget error:', err);
    return json(500, { error: err?.message || 'Submit failed' });
  }
}

function json(statusCode: number, obj: unknown) {
  return { statusCode, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(obj) };
}
