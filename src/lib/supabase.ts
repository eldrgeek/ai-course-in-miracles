// SOMA Auth — consumed via @supabase/supabase-js directly (the bundler path;
// static sites use packages/auth/soma-auth.iife.js instead — see
// soma-platform/packages/auth/index.js, which this file mirrors the shape of
// so the two consumption paths stay interchangeable). SOMA-APP-STANDARD §4.
import { createClient } from '@supabase/supabase-js';
import { SOMA_AUTH_CONFIG } from './somaAuthConfig';

export const supabase = createClient(SOMA_AUTH_CONFIG.url, SOMA_AUTH_CONFIG.anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
