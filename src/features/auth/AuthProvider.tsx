import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { HAS_OWN_SUPABASE_PROJECT } from '@/lib/somaAuthConfig';
import { fetchLastLocation } from '@/lib/lastLocation';

// ─────────────────────────────────────────────────────────────────────────────
// AuthProvider — SOMA Auth (§4: consume, don't fork) via @supabase/supabase-js
// directly, mirroring soma-platform/packages/auth's shape (init / getSession /
// onAuthStateChange / signOut). Magic-link (OTP) + Google OAuth, matching the
// shared SOMA Auth standard (SOMA/standards/SOMA-AUTH.md) used by Legends +
// Playmaker.
//
// Also owns the §12 "resume where you left off" redirect target: on a fresh
// sign-in it fetches the user's last_location row once and exposes it so the
// router can redirect there instead of a generic landing page. See
// src/lib/lastLocation.ts and supabase/migrations/0005_last_location.sql.
// ─────────────────────────────────────────────────────────────────────────────

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** True only when VITE_SUPABASE_URL is set — i.e. auth is wired to a real
   *  project rather than the shared-project public default. Gate anything
   *  that assumes app-specific tables (delegations, feedback, etc.) exist. */
  hasOwnProject: boolean;
  /** Set once, right after a session first appears — where §12 should route to. */
  resumePath: string | null;
  signInWithEmail: (email: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [resumePath, setResumePath] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (event, next) => {
      setSession(next);
      if (event === 'SIGNED_IN') {
        const loc = await fetchLastLocation();
        if (!cancelled) setResumePath(loc?.path ?? null);
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value: AuthContextValue = {
    user: session?.user ?? null,
    session,
    loading,
    hasOwnProject: HAS_OWN_SUPABASE_PROJECT,
    resumePath,
    signInWithEmail: async (email: string) => {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: window.location.origin },
      });
      return { error: error?.message ?? null };
    },
    signInWithGoogle: async () => {
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
    },
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth() must be called inside <AuthProvider>');
  return ctx;
}
