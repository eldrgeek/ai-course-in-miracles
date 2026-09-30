// ─────────────────────────────────────────────────────────────────────────────
// appAdmin.ts — server-side "is this caller an admin of THIS app?" gate.
// Two-tier, in preference order, generalized from Playmaker's
// netlify/functions/lib/appAdmin.ts:
//   1. AUTHORITATIVE: profiles.is_admin for the caller's row (same fact RLS
//      would use — see supabase/migrations/0001_profiles.sql).
//   2. FALLBACK: an ADMIN_EMAILS env var (comma-separated), for first boot
//      before anyone has a profiles row yet.
// ─────────────────────────────────────────────────────────────────────────────

import { requireUser, AuthError, type AuthedUser } from './auth';
import { adminJson } from './supabaseAdmin';

function fallbackAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function requireAppAdmin(authHeader: string | undefined): Promise<AuthedUser> {
  const user = await requireUser(authHeader);
  if (!(await isAppAdmin(user))) throw new AuthError('Admins only', 403);
  return user;
}

/** Non-throwing admin check. Pass null for an anonymous caller (always false). */
export async function isAppAdmin(user: AuthedUser | null): Promise<boolean> {
  if (!user) return false;
  try {
    const rows = await adminJson<Array<{ is_admin: boolean }>>(
      `/rest/v1/profiles?id=eq.${user.id}&select=is_admin&limit=1`,
    );
    if (rows?.[0]?.is_admin) return true;
  } catch {
    // Table may not exist yet (fresh clone, migrations not run) — fall through.
  }
  const email = (user.email || '').toLowerCase();
  return !!email && fallbackAdminEmails().includes(email);
}
