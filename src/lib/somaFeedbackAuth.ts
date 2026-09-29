// Wires the soma-feedback widget's optional auth-header hook to this app's
// real Supabase session, so submit-feedback-widget.ts can verify
// is_app_admin() for the caller server-side instead of trusting a client
// claim (SOMA-APP-STANDARD §15 — privilege routing is never a client flag).
// Harvested from playmaker/src/lib/somaFeedbackAuth.ts, generalized.
import { supabase } from './supabase';

declare global {
  interface Window {
    somaFeedbackAuthHeader?: () => Promise<string | null>;
  }
}

export function installSomaFeedbackAuthHook(): void {
  window.somaFeedbackAuthHeader = async () => {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) return null;
      return `Bearer ${data.session.access_token}`;
    } catch {
      return null;
    }
  };
}
