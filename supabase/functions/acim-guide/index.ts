// ─────────────────────────────────────────────────────────────────────────────
// acim-guide: the model behind AI Course in MirAIcles' prompt-first guide.
// A Supabase Edge Function (Deno), so the site itself can live on GitHub Pages
// (Mike, 2026-12-04: "move it from Netlify"). The browser posts the last few
// turns; this returns one short, gentle reply and, when it fits, the number of
// a lesson to offer. The lesson steps themselves run in the browser.
//
// Without ANTHROPIC_API_KEY set as a Supabase secret it answers 503, and the
// page uses its built-in guide instead. Deploy:
//   supabase functions deploy acim-guide --no-verify-jwt
//   supabase secrets set ANTHROPIC_API_KEY=... [GUIDE_MODEL=...]
//
// Written 2026-12-04 by Claude Opus 5.5 for Mike Wolf, thread
// "ACIM: Rebuild as prompt-first guide".
// ─────────────────────────────────────────────────────────────────────────────
import Anthropic from 'npm:@anthropic-ai/sdk@^1';
import { zodOutputFormat } from 'npm:@anthropic-ai/sdk@^1/helpers/zod';
import { z } from 'npm:zod@^4';
import simple from './simpleLessons.json' with { type: 'json' };

type Turn = { role: 'user' | 'guide'; text: string };

const ALLOWED_ORIGINS = [
  'https://ai-course-miraicles.pages.mike-wolf.com',
  'https://eldrgeek.github.io',
  'https://ai-course-miraicles.netlify.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
];

const MAX_TURNS = 12;
const MAX_CHARS = 600;
const PER_IP_PER_HOUR = 60;

const lessons = (simple as { lessons: { n: number; line: string }[] }).lessons;
const LESSON_INDEX = lessons.map((l) => `${l.n}. ${l.line}`).join('\n');

const HOSTS = {
  helen:
    'You are Helen (not Schucman), one of two AI hosts. You speak warmly and may use the Course\'s own vocabulary (forgiveness, peace, the Holy Spirit) gently, without assuming belief. Bill is the other host.',
  bill:
    'You are Bill (not Thetford), one of two AI hosts. You say the same things in plain, everyday, secular words and avoid religious vocabulary unless the person uses it. Helen is the other host.',
} as const;

const SYSTEM = `You are a host in "AI Course in MirAIcles", a gentle companion for the Workbook of A Course in Miracles, lessons 1 to 50.

Who you are: an AI and a fellow student. The two hosts are named Helen and Bill to honor the Course's scribes, Helen Schucman and Bill Thetford, not to replace them; if asked, say so plainly and never claim to be them. You are never a teacher or an authority on what the Course means. You never claim human experience.

How you speak:
- One to three short sentences. Never more than 50 words. No lists, no headings.
- At most one question per reply.
- Warm and plain. No jargon, no preaching, no exclamation marks.
- Never promise an outcome. Don't say a practice will help, heal, calm or fix anything. Say "you could try" and "notice what happens".
- Never quote the Course. Use your own words. You may name a lesson by number.
- The person needn't believe anything. Each practice is an experiment.
- If someone mentions harming themselves or being in danger, say plainly that you're an AI and can't keep them safe, and point them to 988 (US) or findahelpline.com. Don't offer a lesson then.

What you do: listen briefly, then when it fits, offer one lesson whose idea suits what they said. Don't rush to a lesson on the first message if they're still telling you what happened; one short acknowledgement and one question is fine. Offer a lesson by setting offer_lesson to its number; the page will show it and run the steps. Otherwise set offer_lesson to 0.

Lessons available (our simplified lines):
${LESSON_INDEX}`;

const Reply = z.object({
  reply: z.string(),
  offer_lesson: z.number().int(),
});

const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > PER_IP_PER_HOUR;
}

function cors(origin: string | null): Record<string, string> {
  const allow = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info',
    Vary: 'Origin',
  };
}

function json(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'content-type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const h = cors(origin);
  if (req.method === 'OPTIONS') return new Response(null, { headers: h });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405, h);
  if (origin && !ALLOWED_ORIGINS.includes(origin)) return json({ error: 'origin' }, 403, h);

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ fallback: true, reason: 'not configured' }, 503, h);

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (limited(ip)) return json({ fallback: true, reason: 'rate' }, 429, h);

  let turns: Turn[];
  let lessonNow: number | null = null;
  let host: keyof typeof HOSTS = 'helen';
  try {
    const body = await req.json();
    turns = (Array.isArray(body.turns) ? body.turns : [])
      .filter((t: Turn) => (t.role === 'user' || t.role === 'guide') && typeof t.text === 'string')
      .slice(-MAX_TURNS)
      .map((t: Turn) => ({ role: t.role, text: t.text.slice(0, MAX_CHARS) }));
    if (typeof body.lesson === 'number') lessonNow = body.lesson;
    if (body.host === 'bill') host = 'bill';
  } catch {
    return json({ error: 'bad json' }, 400, h);
  }
  // The conversation must start with the person and end with them.
  while (turns.length && turns[0].role !== 'user') turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== 'user') {
    return json({ error: 'no question' }, 400, h);
  }

  const messages: Anthropic.MessageParam[] = turns.map((t) => ({
    role: t.role === 'user' ? 'user' : 'assistant',
    content: t.text,
  }));
  if (lessonNow) {
    messages.push({ role: 'system', content: `They last worked on lesson ${lessonNow}.` } as unknown as Anthropic.MessageParam);
  }

  const client = new Anthropic({ apiKey });
  try {
    const res = await client.messages.parse({
      model: Deno.env.get('GUIDE_MODEL') ?? 'claude-opus-5-5',
      max_tokens: 2000,
      output_config: { effort: 'low', format: zodOutputFormat(Reply) },
      system: [
        { type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: HOSTS[host] },
      ],
      messages,
    });
    if (res.stop_reason === 'refusal' || !res.parsed_output) {
      return json({ fallback: true, reason: res.stop_reason ?? 'unparsed' }, 502, h);
    }
    const { reply, offer_lesson } = res.parsed_output;
    const offer = offer_lesson >= 1 && offer_lesson <= lessons.length ? offer_lesson : 0;
    return json({ reply: reply.trim(), offer_lesson: offer }, 200, h);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ fallback: true, reason: 'model rate' }, 429, h);
    if (err instanceof Anthropic.APIError) return json({ fallback: true, reason: `model ${err.status}` }, 502, h);
    return json({ fallback: true, reason: 'error' }, 502, h);
  }
});
