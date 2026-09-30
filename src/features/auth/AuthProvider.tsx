import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { HAS_OWN_SUPABASE_PROJECT } from '@/lib/somaAuthConfig';
import { fetchLastLocation } from '@/lib/lastLocation';
import { safeNextPath } from '@/lib/safeNextPath';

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

export type E2EAuthStub = { email: string; name?: string };

declare global {
  interface Window {
    __ACIM_E2E_AUTH__?: E2EAuthStub | null;
  }
}

function e2eUserFromStub(stub: E2EAuthStub): User {
  return {
    id: 'e2e-user-id',
    aud: 'authenticated',
    role: 'authenticated',
    email: stub.email,
    email_confirmed_at: new Date().toISOString(),
    phone: '',
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: stub.name ? { full_name: stub.name } : {},
    identities: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    is_anonymous: false,
  };
}

function e2eSessionFromStub(stub: E2EAuthStub): Session {
  const user = e2eUserFromStub(stub);
  return {
    access_token: 'e2e-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: 'e2e-refresh',
    user,
  };
}

function redirectUrlForPath(path: string): string {
  const safe = safeNextPath(path, '/');
  return `${window.location.origin}${safe}`;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  hasOwnProject: boolean;
  resumePath: string | null;
  signInWithEmail: (email: string, nextPath?: string) => Promise<{ error: string | null }>;
  signInWithGoogle: (nextPath?: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function initialSession(): Session | null {
  if (typeof window !== 'undefined' && window.__ACIM_E2E_AUTH__) {
    return e2eSessionFromStub(window.__ACIM_E2E_AUTH__);
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(initialSession);
  const [loading, setLoading] = useState(() => initialSession() === null);
  const [resumePath, setResumePath] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const stub = typeof window !== 'undefined' ? window.__ACIM_E2E_AUTH__ : undefined;
    if (stub) {
      setSession(e2eSessionFromStub(stub));
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (event, next) => {
      if (window.__ACIM_E2E_AUTH__) return;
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
    signInWithEmail: async (email: string, nextPath = '/') => {
      if (window.__ACIM_E2E_AUTH__) {
        return { error: null };
      }
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectUrlForPath(nextPath) },
      });
      return { error: error?.message ?? null };
    },
    signInWithGoogle: async (nextPath = '/') => {
      if (window.__ACIM_E2E_AUTH__) return;
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: redirectUrlForPath(nextPath) },
      });
    },
    signOut: async () => {
      if (window.__ACIM_E2E_AUTH__) {
        window.__ACIM_E2E_AUTH__ = null;
        setSession(null);
        return;
      }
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
