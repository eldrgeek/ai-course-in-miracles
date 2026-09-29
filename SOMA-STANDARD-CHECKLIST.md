# SOMA-APP-STANDARD compliance — soma-app-template

Maps every numbered standard in `SOMA-APP-STANDARD.md` (`~/Projects/SOMA/`)
to where it's implemented in this repo, or why it's stubbed/deferred.
Honest grading — this is the proof-of-compliance artifact, not a sales page.

Legend: ✅ live · 🟡 partial/scaffolded (needs per-app filling-in) · ⚪ stubbed
(runs, but fake/heuristic — needs live creds or a real model to go live) ·
⬜ deferred (not built this pass, documented why).

| § | Standard | Status | Where |
|---|---|---|---|
| 1 | Host pair | 🟡 | `src/lib/hostPair.ts` (placeholder names), `src/components/HostPair.tsx` (rendered on Home). Every fork must name both hosts here before shipping — the human-host name is a literal placeholder string on purpose, so it fails loud if left in. |
| 2 | RSI loop | 🟡 | The "simple fix" half is live: soma-feedback widget → clarify loop → review/build queue → Rigg notification (§8/§15/§15a below). The "complex change: co-editable window" (human+AI jointly editing the change artifact) is **not built** — no live SOMA app has built it yet either (Legends' own scorecard: "co-editable window unbuilt"). Deferred, not a template gap specifically. |
| 3 | Collaboration space | ⬜ | Not built. The standard names `soma-review` v2 / roundtable as the reference pattern; neither is wired into this template. Portfolio-wide gap (Legends ❌, Playmaker 🟡 per the standard's own scorecard) — out of scope for a template pass; the merger with soma-guide (see the standard's "Collaboration space × guide widget" section) is sequenced after soma-review v2.1 hardens, per the standard's own note. |
| 4 | Consume, don't fork | ✅ | Auth: `@supabase/supabase-js` direct, mirroring `soma-platform/packages/auth`'s API shape (`src/lib/supabase.ts`). Guide: CDN-loaded (`src/components/GuideMount.tsx`), never vendored. soma-feedback: vendored **unmodified** copy (`public/vendor/soma-feedback/`) — behavior itself is never forked, only the artifact is copied per-site as the standard's own §8 adoption instructions require. |
| 5 | Open by default | ✅ | `LICENSE` (MIT) added at repo root — this is infrastructure, no partner content to redact. |
| 6 | Named minds | 🟡 | `src/lib/hostPair.ts`'s `AI_HOST` is the named-mind slot; the guide persona (`public/js/soma-guide-config.js`) is named "Ada" as a worked example. Every fork should rename both to its own AI colleague. |
| 7 | Show, don't tell | 🟡 | The **interactive** half is live and real: `public/js/soma-guide-config.js` ships a working `template-tour` walkthrough (3 real steps, real selectors, hits an actual DOM element — `.soma-feedback-tab` — not a placeholder). The **recorded video** half (demo-producer pipeline: script → ElevenLabs → Playwright capture → ffmpeg mux) is **not run** — that pipeline needs a live deployed URL and demo/admin accounts, neither of which a from-clone template has yet. Run it once the fork is actually deployed. |
| 8 | Feedback lifecycle | ⚪ | The full clarify/accept/routing flow is live and tested against the real widget contract: `netlify/functions/submit-feedback-widget.ts`. **Stub:** `netlify/functions/lib/clarity.ts`'s `classify()` is a length/keyword heuristic, not an LLM call — the canonical `soma-feedback-svc` backend uses a real model; wiring one needs an API key this template doesn't ship with. Swap the function body; the `{status, question?}` contract is the only thing callers depend on. |
| 9 | UI Conventions — tooltips | ✅ | `src/components/Tooltip.tsx`, ported near-verbatim from Playmaker's reference implementation (120ms show / 60ms hide / text-sm / keyboard-focus-visible / `aria-describedby`+`role="tooltip"`). Demoed live on Home. |
| 9 | UI Conventions — modifier-intent | ⬜ | Not built in this template. The pattern (Shift/Cmd-click for a power variant, long-press on touch) needs a concrete pair of "safe default vs. unequivocal power action" to demonstrate against (Playmaker's is cast-strip insert-vs-provision); this template has no such pair yet. Documented here so a fork adds it against its own first real click-to-insert-vs-provision-style control. |
| 10 | Action feedback / no silent success | ✅ | **New build** — filed-not-built everywhere else in the portfolio. `src/lib/toast.tsx` (`ToastProvider`/`useToast`), wired into `SignIn.tsx` and `AiPartners.tsx`/`FeedbackQueue.tsx` actions. |
| 11 | Single active voice + click-to-play state | ✅ | **New build** — also filed-not-built elsewhere. `src/lib/voiceManager.ts` (module-level exclusive-playback registry, real `play`/`playing`/`ended`/`error` event-driven states) + `src/lib/usePlaybackState.ts` (React binding). Demoed live on Home with two competing "voices." |
| 12 | Resume where you left off | ✅ | **New build** — the standard's own note says this needed "a small schema decision first"; this template makes it: `supabase/migrations/0005_last_location.sql` (one row per user) + `src/lib/lastLocation.ts` + `src/components/RouteRecorder.tsx` (records on every route change, redirects once on sign-in). |
| 13 | A real favicon | ✅ | `public/favicon.svg` (distinctive mark, not a framework default) + `favicon-{16,32,48}.png` + `apple-touch-icon.png` (180×180), all real files, wired via real `<link>` tags in `index.html`, plus `theme-color`. Generated via `npx sharp-cli` (no ImageMagick/rsvg-convert available in the build environment — sharp-cli was the one rasterizer that worked headless). **Gap:** no `.ico` fallback for legacy Windows shortcuts — minor, easy follow-up with an ICO packer if ever needed. |
| 14 | Agent/Delegation | ✅ (schema) 🟡 (wiring) | `supabase/migrations/0002_delegations.sql` — `delegations`, `agent_actions`, `soma_acts_for()` predicate, ported from Playmaker's reference implementation. **What's NOT done:** this template has no domain tables of its own (no "plays"/"characters" equivalent) to wire `soma_acts_for()` into — a fork must additively OR it into its own domain RLS the same way Playmaker wired it into `plays`/`characters`/`scenes`/`notes`. The predicate and the audit trail are ready; there's just nothing app-specific to protect yet. |
| 14a | AI ingress | ✅ | Full pairing handshake, ported from Playmaker's reference implementation (renamed `pmk_*` → `soma_agent_*` / `soma_*` RPCs): `netlify/functions/agent-pair-{start,approve,poll}.ts`, `netlify/functions/lib/{agentIngress,agentJwt,auth}.ts`, `supabase/migrations/0003_agent_ingress.sql` + `0006_agent_partners_rpc.sql`, UI at `src/features/agents/AiPartners.tsx` (`/agents` route). Only the **human-initiated** pairing entry point (human mints the code first) is not built — the AI-initiated direction (steps 1/2 as specified) is what's implemented; §14a explicitly allows either. |
| 15 | Privilege-routed feedback queue + admin page | ✅ | `netlify/functions/submit-feedback-widget.ts` routes by server-verified admin status (never a client flag) into `feedback.status`. Admin page: `src/features/admin/FeedbackQueue.tsx` (`/admin` route) — Review / Build queue / Waiting review / Changelog tabs, realtime-subscribed. Leaner than Playmaker's 631-line reference (no per-entry changelog verdict box, no search) but implements the same lifecycle. |
| 15a | Build-request lifecycle + Rigg | ✅ (logic) ⚪ (notification) | Full three-stage model (`build_requests.status`: requested/in_progress → completed → reviewed), item-level dedupe (not app-level — the corrected-in-production lesson), stale-request warning + "Notify Rigg again"/"Cancel", scheduled sweep (`netlify.toml`'s `check-stale-build-requests` cron). **Stub:** the Rigg notification itself (`netlify/functions/lib/boardCard.ts`) degrades gracefully to a no-op when `CLAUDE_EMAIL_ADDRESS`/`CLAUDE_EMAIL_PW` aren't set (this template's default) — the DB rows and lifecycle are real either way; only the email ping needs live creds. **Scope cut, flagged:** `update-build-request.ts`'s `requested→in_progress→completed` transitions are gated behind the same admin JWT as everything else rather than a separate worker-only credential for Rigg — a real deployment should split that, same as Playmaker's own reference notes as a follow-up. |
| 15b | Multi-app federation | ✅ | `src/lib/appConfig.ts` + `netlify/functions/lib/appConfig.ts` — the single-source `APP_ID`/`APP_NAME` pair every other file imports from. Forking is "copy the repo, change these two constants," per the standard's own reference fix on Playmaker (2026-07-09). |

## Summary

- **Fully live, new-built for this template:** §10, §11, §12 — the three
  standards every other live SOMA app had only "filed, not built."
- **Fully live, ported from Playmaker's reference implementation:** §4
  (partially), §9 tooltips, §14, §14a, §15, §15a (logic), §15b, §13.
- **Scaffolded, needs per-app filling-in (not a template defect, an
  expected fork step):** §1, §6, §7 (video half).
- **Stubbed pending live credentials/model:** §8's clarity classifier,
  §15a's board-card email.
- **Deferred, documented, matches the rest of the portfolio's own gaps:**
  §2 (co-editable window half), §3 (collaboration space), §9
  (modifier-intent — no concrete pair to demo against yet).

Authorship: 2026-07-09, Claude (Dee, Sonnet 5), SOMA engineering lead, for
Claude-COO, from Mike Wolf's "build both — the app and the scaffolder" directive.
