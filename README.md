# AI Course in MirAIcles

A chat-first, AI-assisted course built on paraphrased lessons, each linked to the canonical text. A SOMA app.

## Prompt-first guide (2026-12-04)

The front door is one box and two AI hosts, Helen (not Schucman) and Bill (not Thetford), who honor the scribes of the Course but do not replace them. You type or talk; the host answers in a sentence or three and, when it fits, walks you through a simplified Workbook lesson one step at a time. Rebuilt on Mike Wolf's direction by Claude Opus 5.5 (thread "ACIM: Rebuild as prompt-first guide").

- `src/pages/GuidePage.tsx`, `src/guide/`: the page, the built-in engine (`engine.ts`), voice (`speech.ts`, the browser's own speech), device memory (`store.ts`), the hosts (`host.ts`).
- `src/guide/simpleLessons.json`: lessons 1-50 simplified (one line, a sentence to say, three steps, one question). The full paraphrases stay in `content/lessons/` and the old study pages at `/study`.
- `supabase/functions/acim-guide/`: the model behind the hosts, a Supabase Edge Function. Without `ANTHROPIC_API_KEY` it answers 503 and the built-in engine answers instead. Deploy with `supabase functions deploy acim-guide --no-verify-jwt`. Keep its `simpleLessons.json` identical to the page's (a test checks).
- Hosting: GitHub Pages (static); no Netlify functions remain.
