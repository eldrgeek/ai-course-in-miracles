// ─────────────────────────────────────────────────────────────────────────────
// lastLocation — SOMA-APP-STANDARD §12, "resume where you left off." Filed-
// not-built in Playmaker (§12's note: "needs a small schema decision first —
// a column on the user/session row vs. a separate lightweight table"). This
// template makes that decision: a tiny `last_location` table, one row per
// user, upserted on every route change and read once at sign-in to redirect.
//
// This is intentionally the smallest viable version: path + optional label.
// An app with deep in-document state (scroll offset, cursor position) should
// extend the `detail` jsonb column rather than add new columns — see
// supabase/migrations/0005_last_location.sql.
// ─────────────────────────────────────────────────────────────────────────────
import { supabase } from './supabase';

export interface LastLocation {
  path: string;
  label?: string;
  detail?: Record<string, unknown>;
}

/** Fire-and-forget: record where the signed-in user is right now. Never throws. */
export async function recordLastLocation(loc: LastLocation): Promise<void> {
  try {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return;
    await supabase.from('last_location').upsert(
      {
        user_id: user.id,
        path: loc.path,
        label: loc.label ?? null,
        detail: loc.detail ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );
  } catch {
    // Best-effort. A failed write here must never block navigation.
  }
}

/** Read the signed-in user's last location, or null (fresh user / signed out / no row yet). */
export async function fetchLastLocation(): Promise<LastLocation | null> {
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return null;
    const { data, error } = await supabase
      .from('last_location')
      .select('path,label,detail')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error || !data) return null;
    return { path: data.path, label: data.label ?? undefined, detail: data.detail ?? undefined };
  } catch {
    return null;
  }
}
