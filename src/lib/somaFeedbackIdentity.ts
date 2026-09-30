// Wires the soma-feedback widget's optional identity hook (SOMA-APP-STANDARD
// §8, item 2: auto-populate name/email for signed-in users) to this app's
// real Supabase session. Harvested from playmaker/src/lib/somaFeedbackIdentity.ts
// (WQ-128) — same contract, generalized (no Playmaker-specific fields).
//
// The widget reads window.somaFeedbackIdentity fresh every time its panel
// opens (never cached), so installing this once at app start is enough.
import { supabase } from './supabase';

export interface SomaFeedbackIdentity {
  name?: string;
  email?: string;
}

declare global {
  interface Window {
    somaFeedbackIdentity?: () => Promise<SomaFeedbackIdentity | null>;
  }
}

export function installSomaFeedbackIdentityHook(): void {
  window.somaFeedbackIdentity = async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) return null;
    const user = data.session.user;
    if (!user) return null;
    const name =
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      undefined;
    const email = user.email || undefined;
    if (!name && !email) return null;
    return { name, email };
  };
}
