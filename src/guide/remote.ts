// The model brain, reached as a Supabase Edge Function (supabase/functions/acim-guide).
// Any failure, slowness or "not configured" answer returns null, and the
// caller uses the built-in engine instead. Once the function says it isn't
// configured, the page stops asking for the rest of the visit.
import { SOMA_AUTH_CONFIG } from '@/lib/somaAuthConfig';

export type RemoteTurn = { role: 'user' | 'guide'; text: string };
export type RemoteReply = { reply: string; offer_lesson: number };

const ENDPOINT =
  (import.meta.env.VITE_GUIDE_URL as string | undefined) ||
  `${SOMA_AUTH_CONFIG.url}/functions/v1/acim-guide`;

let unavailable = false;

export function remoteAvailable(): boolean {
  return !unavailable && !/[?&]brain=local\b/.test(globalThis.location?.search ?? '');
}

export async function askRemote(
  turns: RemoteTurn[],
  lesson: number | null,
  host: 'helen' | 'bill' = 'helen',
  timeoutMs = 20000,
): Promise<RemoteReply | null> {
  if (!remoteAvailable()) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        apikey: SOMA_AUTH_CONFIG.anonKey,
      },
      body: JSON.stringify({ turns: turns.slice(-12), lesson, host }),
      signal: ctrl.signal,
    });
    if (res.status === 503 || res.status === 404) unavailable = true;
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<RemoteReply>;
    if (typeof data.reply !== 'string' || !data.reply.trim()) return null;
    return { reply: data.reply.trim(), offer_lesson: Number(data.offer_lesson) || 0 };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
