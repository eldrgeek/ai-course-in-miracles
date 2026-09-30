// SOMA Auth config — safe in client code (anon/public key only), mirrors
// soma-platform/packages/auth/soma-auth-config.js for the bundler (non-static-
// site) consumption path. SOMA-APP-STANDARD §4: consume, don't fork.
//
// Values come from Vite env vars so each deployment can point at either the
// shared SOMA identity project (soma_profiles lives here — see the scaffolder
// schema's `identity_project: shared-soma`) or a fresh per-app Supabase
// project. Defaults below are the shared SOMA project's public anon key
// (safe to publish — RLS gates everything) so the template runs out of the
// box without any local setup; override in .env.local for a real app.
export const SOMA_AUTH_CONFIG = {
  url: import.meta.env.VITE_SUPABASE_URL || 'https://omfwcodoimjmbrhssvfl.supabase.co',
  anonKey:
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_vi2qDWjozUJ5mi9dwirkLA_rj6UaqLf',
};

/** True once a real, app-specific project is configured (vs. the shared-project default). */
export const HAS_OWN_SUPABASE_PROJECT = Boolean(import.meta.env.VITE_SUPABASE_URL);
