/* SOMA App Template — static knowledge pack for the AI host (soma-guide inference).
 * Filled from soma-platform/templates/soma-affordances/bill/knowledge.template.js.
 * Replace this content with your own app's facts when you fork the template.
 */
window.SiteKnowledge = `
SOMA App Template

ORGANIZATION OVERVIEW:
This is the SOMA app template — a runnable reference implementation of every
numbered standard in SOMA-APP-STANDARD.md. It exists so a new SOMA app can be
born already compliant instead of retrofitting standards after the fact.

KEY FEATURES:
- SOMA Auth: magic-link + Google sign-in (shared Supabase project by default).
- Host pair: a named human host and a named AI host, shown on the home page.
- Feedback: the soma-feedback widget (bottom-left tab) files feedback through
  a clarify loop, then routes to a review or build queue depending on whether
  the submitter is an admin.
- AI partners: sign in, then visit /agents to pair an AI partner via a
  copy/paste-free code (SOMA-APP-STANDARD §14a).
- Admin: /admin shows the review queue, build queue, and changelog.

SITE SECTIONS:
- Home (/): overview, host pair, tooltip + single-voice demos.
- Sign in (/sign-in): SOMA Auth.
- Admin (/admin): feedback + build-request lifecycle (admins only).
- AI partners (/agents): pairing UI (signed-in users only).
`;
