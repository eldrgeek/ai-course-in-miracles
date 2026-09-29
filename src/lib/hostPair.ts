// ─────────────────────────────────────────────────────────────────────────────
// Host pair — SOMA-APP-STANDARD §1 + §6 (named minds). Every SOMA app has a
// named human host AND a named AI host; both steward the app and its
// community, not just answer questions. Fork this file for a new app: name
// both hosts here, once, and every surface that renders the host pair (the
// About/Community page, the guide persona config, the admin footer) reads
// from this single source instead of a hardcoded string scattered per file —
// same discipline as appConfig.ts's APP_ID/APP_NAME (§15b).
// ─────────────────────────────────────────────────────────────────────────────

export interface Host {
  name: string;
  role: string;
  bio: string;
  avatar?: string; // emoji or image path
}

/** Placeholder until Mike confirms the human host name. */
export const HUMAN_HOST_CONFIRMED = false;

export const HUMAN_HOST: Host = {
  name: 'Mike', // CONFIRMED: false — placeholder awaiting Mike's confirmation
  role: 'Human host',
  bio: 'The human who stewards this app and its community.',
};

/** Working AI host name; Mike has not ruled yet — change `name` here when he does. */
export const AI_HOST_CONFIRMED = false;

export const AI_HOST: Host = {
  name: 'Tandem', // unconfirmed, change here when Mike rules
  role: 'AI host',
  avatar: '🤖',
  bio:
    'The AI host is more than a chatbot — it stewards the app and its community ' +
    'alongside the human host (SOMA-APP-STANDARD §1). Give it a real name, a ' +
    'personality, and wire its greeting/persona in js/soma-guide-config.js ' +
    '(persona.name, persona.avatar, persona.greeting).',
};
