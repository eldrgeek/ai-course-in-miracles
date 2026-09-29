// ─────────────────────────────────────────────────────────────────────────────
// supabaseAdmin.ts — service-role PostgREST/Auth-Admin fetch helpers, shared
// by every function that needs to bypass RLS (agent ingress, feedback
// routing, build-queue lifecycle). Harvested from Playmaker's
// netlify/functions/lib/agentIngress.ts's adminFetch/adminJson, generalized
// out of that file so non-agent functions can use it too without importing
// agent-specific code.
// ─────────────────────────────────────────────────────────────────────────────

export function adminEnv(): { url: string; serviceKey: string } {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      'Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. DEPLOY GATE: set both in Netlify env ' +
        '(or .env.local for `netlify dev`) — see .env.example.',
    );
  }
  return { url, serviceKey };
}

export async function adminFetch(path: string, init?: RequestInit): Promise<Response> {
  const { url, serviceKey } = adminEnv();
  return fetch(`${url}${path}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...(init?.headers as Record<string, string> | undefined),
    },
  });
}

export async function adminJson<T = any>(path: string, init?: RequestInit): Promise<T> {
  const resp = await adminFetch(path, init);
  if (!resp.ok) {
    const detail = await resp.text();
    throw new Error(`supabaseAdmin: ${path} -> ${resp.status}: ${detail.slice(0, 300)}`);
  }
  const text = await resp.text();
  return (text ? JSON.parse(text) : null) as T;
}
