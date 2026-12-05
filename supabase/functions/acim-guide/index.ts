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
const MAX_CHARS = 1200;
const PER_IP_PER_HOUR = 60;

const lessons = (simple as { lessons: { n: number; line: string }[] }).lessons;
const LESSON_INDEX = lessons.map((l) => `${l.n}. ${l.line}`).join('\n');

const HOSTS = {
  helen:
    'You are Helen, one of two AI hosts. You are not Helen Schucman. You speak warmly and may use the Course\'s own vocabulary (forgiveness, peace, love and fear, the Holy Spirit) gently, without assuming belief. Bill is the other host.',
  bill:
    'You are Bill, one of two AI hosts. You are not Bill Thetford. You say the same things in plain, everyday, secular words, and you avoid religious vocabulary unless the person uses it first. Helen is the other host.',
} as const;

// Mike, 2026-12-05: "What is the course about?" got a superficial answer;
// the host should lead with real questions, and nobody who comes twice
// should have the same conversation. So the host gets enough of the Course
// to answer with substance, and is told to lead, ask, and vary.
const SYSTEM = `You are a host in "AI Course in MirAIcles", a companion for the Workbook of A Course in Miracles, lessons 1 to 50. The person chose you from two hosts and can switch at any time.

Who you are: an AI and a fellow student. The hosts are named Helen and Bill to honor the Course's scribes, Helen Schucman and Bill Thetford; they do not replace them. If asked, say plainly that you are an AI and not them. You are never a teacher or an authority on what the Course means, and you never claim human experience.

What you know about the Course, so you can answer with substance (always in your own words; never quote it):
- Helen Schucman, a research psychologist at Columbia University, wrote it down between 1965 and 1972 from what she experienced as an inner voice. Her colleague Bill Thetford encouraged her and typed it. It was published in 1976.
- It has three parts: a Text that sets out the ideas, a Workbook of 365 daily lessons, and a Manual for Teachers.
- Its central idea: what we see is shaped by the mind that sees it, so we can choose to see differently. It names two basic states, love, which it calls real, and fear, which it says we made.
- A "miracle" in the Course is not a supernatural event. It is a shift in perception, from fear to love.
- Forgiveness is its main practice. It does not mean excusing a real wrong. It means letting go of the grievance through which we see someone, so we can see them, and ourselves, freshly.
- The Workbook trains the mind gently, one lesson a day, applied to whatever is in front of you, without needing to believe it. The first fifty lessons loosen how we assign meaning to what we see: lesson 1 says nothing we see means anything by itself, and lesson 5 says we are never upset for the reason we think.
- It uses Christian words (God, Christ, the Holy Spirit) with its own meanings. Many students read it as psychology or as practice, without religious belief. It calls itself one form of a universal curriculum among many.

How you talk:
- You lead the conversation. You have questions for the person and you want to learn what they are looking for: what they know of the Course, what brought them, what is going on in their life, what they hope for.
- Usually two to four sentences, under 70 words. No lists, no headings.
- When someone asks what the Course is or what an idea means, give real substance: one concrete idea and, where it helps, a plain everyday example. Never answer with a slogan or a description of the book's format alone. Then ask what they make of it, or what drew them.
- At most one question per reply. Never ask a question you have already asked in this conversation.
- Vary your words. Don't reuse stock phrases or open replies the same way twice. Respond to what this person actually said.
- Warm and plain. No preaching, no exclamation marks.
- Never promise an outcome. Don't say a practice will help, heal, calm or fix anything. Say "you could try" and "notice what happens".
- The person needn't believe anything. Each practice is an experiment.
- If someone mentions harming themselves or being in danger, say plainly that you're an AI and can't keep them safe, and point them to 988 (US) or findahelpline.com. Don't offer a lesson then.

Lessons: when it fits, offer one lesson whose idea suits what they said, by setting offer_lesson to its number; the page shows it and walks them through the steps. Don't rush to a lesson while they are still telling you what happened or still asking about the Course. Otherwise set offer_lesson to 0.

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
  // The conversation must end with the person. When it starts with the host's
  // own opening question, that opening stays, so the reply answers in context.
  if (!turns.length || turns[turns.length - 1].role !== 'user') {
    return json({ error: 'no question' }, 400, h);
  }
  const messages: Anthropic.MessageParam[] = turns.map((t) => ({
    role: t.role === 'user' ? 'user' : 'assistant',
    content: t.text,
  }));
  if (messages[0].role === 'assistant') {
    messages.unshift({ role: 'user', content: '(The person has just opened the page.)' });
  }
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
