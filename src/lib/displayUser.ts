import type { User } from '@supabase/supabase-js';

export function userDisplayLabel(user: User): string {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const full = meta?.full_name ?? meta?.name;
  if (typeof full === 'string' && full.trim()) {
    const first = full.trim().split(/\s+/)[0];
    if (first) return first;
  }
  const email = user.email ?? '';
  const local = email.split('@')[0]?.trim();
  return local || 'Account';
}
