import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthProvider';
import { APP_ID } from '@/lib/appConfig';
import { useToast } from '@/lib/toast';

// ─────────────────────────────────────────────────────────────────────────────
// FeedbackQueue — SOMA-APP-STANDARD §15 (privilege-routed feedback queue +
// admin review page) and §15a (the build-request lifecycle, dedupe guard, and
// Rigg). Leaner than Playmaker's 631-line reference (src/features/admin/
// FeedbackQueue.tsx) but implements the same three-stage model:
//
//   Review        feedback.status = 'new'                      -> Accept / Dismiss
//   Build queue   feedback.status = 'queued'                    -> Start build (N)
//   Waiting review build_requests.status = 'completed'           -> Mark reviewed
//   Changelog     build_requests.status = 'reviewed'             -> read-only feed
//
// "Start build" is a NOTIFICATION, not a dispatcher (§15a) — it files ONE
// build_requests row covering whatever queued feedback isn't already covered
// by another open request (item-level dedupe, not app-level — §15a's
// corrected-in-production lesson). Advancing requested -> in_progress ->
// completed is Rigg's job, done externally (a script/dispatched worker calling
// update-build-request.ts), never a button on THIS page. The one admin action
// on a completed batch is "Mark reviewed," which is what promotes it to the
// changelog (§15a: "the changelog write must happen at the reviewed
// transition, not at completed").
//
// Realtime: subscribes to postgres_changes on feedback + build_requests so the
// page updates live without a refresh (§15a: "should happen even when I'm on
// the page").
// ─────────────────────────────────────────────────────────────────────────────

type FeedbackRow = {
  id: string;
  app: string;
  text: string;
  page: string | null;
  area: string | null;
  name: string | null;
  email: string | null;
  status: 'new' | 'queued' | 'dismissed' | 'shipped';
  is_admin: boolean;
  created_at: string;
};

type BuildRequestRow = {
  id: string;
  app: string;
  requested_at: string;
  item_count: number;
  status: 'requested' | 'in_progress' | 'completed' | 'reviewed' | 'cancelled';
  started_at: string | null;
  completed_at: string | null;
  reviewed_at: string | null;
  last_escalated_at: string | null;
  notes: string | null;
};

const STALE_MS = 2 * 60 * 60 * 1000; // 2 hours, matching the §15a reference threshold

type Tab = 'review' | 'queue' | 'waiting' | 'changelog';

export default function FeedbackQueue() {
  const { session } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>('review');
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [requests, setRequests] = useState<BuildRequestRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    setLoading(true);
    const [fb, br] = await Promise.all([
      supabase.from('feedback').select('*').eq('app', APP_ID).order('created_at', { ascending: false }),
      supabase.from('build_requests').select('*').eq('app', APP_ID).order('requested_at', { ascending: false }),
    ]);
    if (!fb.error && fb.data) setFeedback(fb.data as FeedbackRow[]);
    if (!br.error && br.data) setRequests(br.data as BuildRequestRow[]);
    setLoading(false);
  }

  useEffect(() => {
    void loadAll();
    const channel = supabase
      .channel(`admin-feedback-${APP_ID}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'feedback', filter: `app=eq.${APP_ID}` }, () =>
        loadAll(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'build_requests', filter: `app=eq.${APP_ID}` },
        () => loadAll(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reviewItems = useMemo(() => feedback.filter((f) => f.status === 'new'), [feedback]);
  const queuedItems = useMemo(() => feedback.filter((f) => f.status === 'queued'), [feedback]);
  const openRequests = useMemo(
    () => requests.filter((r) => r.status === 'requested' || r.status === 'in_progress'),
    [requests],
  );
  const waitingReview = useMemo(() => requests.filter((r) => r.status === 'completed'), [requests]);
  const changelog = useMemo(() => requests.filter((r) => r.status === 'reviewed'), [requests]);

  async function authedPost(fn: string, body: unknown) {
    if (!session) throw new Error('Not signed in');
    const res = await fetch(`/.netlify/functions/${fn}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || `${fn} failed`);
    return data;
  }

  async function accept(id: string) {
    try {
      await authedPost('accept-feedback', { id });
      toast('Moved to build queue.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Accept failed', { kind: 'error' });
    }
  }

  async function dismiss(id: string) {
    try {
      await authedPost('dismiss-feedback', { id });
      toast('Dismissed.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Dismiss failed', { kind: 'error' });
    }
  }

  async function startBuild() {
    try {
      const res = await authedPost('notify-build-queue', {});
      toast(res.alreadyOpen ? 'Already covered by an open request.' : 'Rigg notified — build requested.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Notify failed', { kind: 'error' });
    }
  }

  async function escalate(id: string) {
    try {
      await authedPost('escalate-build-request', { id });
      toast('Rigg notified again.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Escalate failed', { kind: 'error' });
    }
  }

  async function cancel(id: string) {
    try {
      await authedPost('update-build-request', { id, status: 'cancelled' });
      toast('Request cancelled — its items stay queued.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Cancel failed', { kind: 'error' });
    }
  }

  async function markReviewed(id: string) {
    try {
      await authedPost('update-changelog-review', { id });
      toast('Marked reviewed — added to changelog.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Review failed', { kind: 'error' });
    }
  }

  const TABS: { id: Tab; label: string; count: number }[] = [
    { id: 'review', label: 'Review', count: reviewItems.length },
    { id: 'queue', label: 'Build queue', count: queuedItems.length },
    { id: 'waiting', label: 'Waiting review', count: waitingReview.length },
    { id: 'changelog', label: 'Changelog', count: changelog.length },
  ];

  return (
    <div className="mx-auto max-w-4xl p-6 text-white">
      <h1 className="mb-1 text-xl font-semibold">Feedback &amp; build queue</h1>
      <p className="mb-6 text-sm text-white/50">SOMA-APP-STANDARD §15 / §15a — {APP_ID}</p>

      <div className="mb-6 flex gap-1 border-b border-white/10">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium ${
              tab === t.id ? 'border-b-2 border-soma-accent text-white' : 'text-white/50 hover:text-white'
            }`}
          >
            {t.label} {t.count > 0 && <span className="ml-1 text-xs text-soma-accent">({t.count})</span>}
          </button>
        ))}
      </div>

      {loading && <p className="text-sm text-white/50">Loading…</p>}

      {!loading && tab === 'review' && (
        <div className="flex flex-col gap-3">
          {reviewItems.length === 0 && <p className="text-sm text-white/50">Nothing pending review.</p>}
          {reviewItems.map((f) => (
            <FeedbackCard key={f.id} f={f} onAccept={() => accept(f.id)} onDismiss={() => dismiss(f.id)} />
          ))}
        </div>
      )}

      {!loading && tab === 'queue' && (
        <div className="flex flex-col gap-4">
          <button
            onClick={startBuild}
            disabled={queuedItems.length === 0}
            className="w-fit rounded-lg bg-soma-accent px-4 py-2 text-sm font-medium disabled:opacity-40"
          >
            Start build ({queuedItems.length})
          </button>

          {openRequests.length > 0 && (
            <div className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-white/60">Build in process</h2>
              {openRequests.map((r) => {
                const stale = Date.now() - new Date(r.requested_at).getTime() > STALE_MS;
                return (
                  <div key={r.id} className="rounded-lg border border-white/10 bg-soma-panel p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span>
                        {r.item_count} item{r.item_count === 1 ? '' : 's'} — {r.status}
                      </span>
                      <span className="text-xs text-white/40">{new Date(r.requested_at).toLocaleString()}</span>
                    </div>
                    {stale && (
                      <div className="mt-2 flex items-center gap-2 rounded-md border border-amber-500/40 bg-amber-950/40 px-2 py-1.5 text-xs text-amber-200">
                        <span>Nobody's picked this up yet.</span>
                        <button onClick={() => escalate(r.id)} className="underline">
                          Notify Rigg again
                        </button>
                        <button onClick={() => cancel(r.id)} className="underline">
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/60">All accepted items</h2>
            {queuedItems.length === 0 && <p className="text-sm text-white/50">Nothing queued.</p>}
            {queuedItems.map((f) => (
              <FeedbackCard key={f.id} f={f} readOnly />
            ))}
          </div>
        </div>
      )}

      {!loading && tab === 'waiting' && (
        <div className="flex flex-col gap-3">
          {waitingReview.length === 0 && <p className="text-sm text-white/50">Nothing shipped and unreviewed.</p>}
          {waitingReview.map((r) => (
            <div key={r.id} className="rounded-lg border border-white/10 bg-soma-panel p-3 text-sm">
              <div className="flex items-center justify-between">
                <span>
                  {r.item_count} item{r.item_count === 1 ? '' : 's'} — shipped{' '}
                  {r.completed_at ? new Date(r.completed_at).toLocaleString() : ''}
                </span>
                <button onClick={() => markReviewed(r.id)} className="rounded-md bg-soma-accent px-3 py-1 text-xs">
                  Mark reviewed
                </button>
              </div>
              {r.notes && <p className="mt-1 text-xs text-white/50">{r.notes}</p>}
            </div>
          ))}
        </div>
      )}

      {!loading && tab === 'changelog' && (
        <div className="flex flex-col gap-3">
          {changelog.length === 0 && <p className="text-sm text-white/50">Nothing shipped yet.</p>}
          {changelog.map((r) => (
            <div key={r.id} className="rounded-lg border border-white/10 bg-soma-panel p-3 text-sm">
              <div className="flex items-center justify-between">
                <span>
                  {r.item_count} item{r.item_count === 1 ? '' : 's'}
                </span>
                <span className="text-xs text-white/40">
                  reviewed {r.reviewed_at ? new Date(r.reviewed_at).toLocaleDateString() : ''}
                </span>
              </div>
              {r.notes && <p className="mt-1 text-xs text-white/50">{r.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FeedbackCard({
  f,
  onAccept,
  onDismiss,
  readOnly,
}: {
  f: FeedbackRow;
  onAccept?: () => void;
  onDismiss?: () => void;
  readOnly?: boolean;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-soma-panel p-3 text-sm">
      <p className="mb-1">{f.text}</p>
      <div className="flex items-center justify-between text-xs text-white/40">
        <span>
          {f.name || f.email || 'anonymous'} {f.area ? `· ${f.area}` : ''} {f.page ? `· ${f.page}` : ''}
          {f.is_admin && ' · admin'}
        </span>
        {!readOnly && (
          <span className="flex gap-2">
            <button onClick={onAccept} className="rounded-md bg-soma-accent px-2 py-1">
              Accept
            </button>
            <button onClick={onDismiss} className="rounded-md border border-white/20 px-2 py-1">
              Dismiss
            </button>
          </span>
        )}
      </div>
    </div>
  );
}
