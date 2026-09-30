import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/lib/toast';

// ─────────────────────────────────────────────────────────────────────────────
// AiPartners — SOMA-APP-STANDARD §14 (delegation) + §14a (AI ingress) UI.
// "Your AI partners" list + "Pair an AI partner" entry point, per §14a's UI
// affordances list. Talks to this app's own agent-pair-* Netlify functions
// (netlify/functions/agent-pair-{start,poll,approve}.ts), reference-
// implemented on Playmaker (AGENT-INGRESS-SPEC.md, 2026-07-07).
//
// Two flows, matching §14a's "either entry point" note:
//   1. AI-initiated (implemented here): the AI calls /agent-pair-start on its
//      own, shows the human a pairing_code by its own channel, and polls.
//      The human just types the code below and confirms — never handles a
//      secret token.
//   2. Human-initiated: swap steps 1/2 (not built in this pass — see
//      SOMA-STANDARD-CHECKLIST.md).
// ─────────────────────────────────────────────────────────────────────────────

interface AgentPartner {
  credential_id: string;
  agent_id: string;
  label: string | null;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export default function AiPartners() {
  const { session, hasOwnProject } = useAuth();
  const { toast } = useToast();
  const [partners, setPartners] = useState<AgentPartner[]>([]);
  const [code, setCode] = useState('');
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    if (!session) return;
    // list_my_agent_partners() — security-definer RPC scoped to auth.uid(),
    // returns display-safe columns only (never token_hash). Direct table
    // reads on agent_credentials are blocked by design (0003's server-only
    // RLS) — see supabase/migrations/0006_agent_partners_rpc.sql.
    const { data, error } = await supabase.rpc('list_my_agent_partners');
    if (!error && data) setPartners((data as AgentPartner[]).filter((p) => !p.revoked_at));
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  async function approve(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || !session) return;
    setBusy(true);
    try {
      const res = await fetch('/.netlify/functions/agent-pair-approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ pairing_code: code.trim().toUpperCase(), label: label.trim() || 'AI partner' }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error || 'Pairing failed');
      toast(`Paired "${body.label}" — it can now act on your behalf.`);
      setCode('');
      setLabel('');
      void refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Pairing failed', { kind: 'error' });
    } finally {
      setBusy(false);
    }
  }

  if (!session) {
    return <p className="text-sm text-white/60">Sign in to pair an AI partner.</p>;
  }

  return (
    <div className="flex flex-col gap-6 text-white">
      {!hasOwnProject && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
          Stub mode: this app is running against the shared SOMA identity project, which has no{' '}
          <code>delegations</code>/<code>agent_credentials</code> tables of its own. Provision a
          per-app Supabase project and run <code>supabase/migrations/</code> to make this live.
        </p>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/60">Your AI partners</h2>
        {partners.length === 0 ? (
          <p className="text-sm text-white/50">No AI partners paired yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {partners.map((p) => (
              <li
                key={p.credential_id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-soma-panel px-3 py-2 text-sm"
              >
                <span>{p.label ?? 'AI partner'}</span>
                <span className="text-xs text-white/40">paired {new Date(p.created_at).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/60">Pair an AI partner</h2>
        <p className="mb-3 text-xs text-white/50">
          Have your AI start pairing (<code>POST /agent-pair-start</code>), then enter the code it shows you. No
          secret ever touches your clipboard.
        </p>
        <form onSubmit={approve} className="flex flex-wrap gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. IZZY-7Q4K"
            className="w-40 rounded-lg border border-white/15 bg-soma-ink px-3 py-2 text-sm uppercase tracking-wider outline-none focus:border-soma-accent"
          />
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label (e.g. Izzy)"
            className="w-40 rounded-lg border border-white/15 bg-soma-ink px-3 py-2 text-sm outline-none focus:border-soma-accent"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-soma-accent px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            {busy ? 'Pairing…' : 'Confirm'}
          </button>
        </form>
      </section>
    </div>
  );
}
