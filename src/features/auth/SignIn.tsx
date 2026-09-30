import { useState } from 'react';
import { useAuth } from './AuthProvider';
import { useToast } from '@/lib/toast';

// SOMA Auth sign-in surface: magic link (email OTP) + Google, matching the
// shared standard (SOMA/standards/SOMA-AUTH.md). §10: the submit action gets
// a toast acknowledgment, not silent success.
export default function SignIn() {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    const { error } = await signInWithEmail(email.trim());
    setBusy(false);
    if (error) {
      toast(`Sign-in failed: ${error}`, { kind: 'error' });
      return;
    }
    setSent(true);
    toast('Magic link sent — check your email.');
  }

  return (
    <div className="mx-auto mt-24 max-w-sm rounded-xl border border-white/10 bg-soma-panel p-8 text-white">
      <h1 className="mb-1 text-xl font-semibold">Sign in</h1>
      <p className="mb-6 text-sm text-white/60">SOMA Auth — magic link or Google.</p>

      {sent ? (
        <p className="text-sm text-emerald-300">
          Check <span className="font-medium">{email}</span> for a sign-in link.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="rounded-lg border border-white/15 bg-soma-ink px-3 py-2 text-sm text-white outline-none focus:border-soma-accent"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-soma-accent px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {busy ? 'Sending…' : 'Send magic link'}
          </button>
        </form>
      )}

      <div className="my-4 flex items-center gap-3 text-xs text-white/40">
        <div className="h-px flex-1 bg-white/10" />
        or
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <button
        onClick={() => void signInWithGoogle()}
        className="w-full rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-white hover:bg-white/5"
      >
        Continue with Google
      </button>
    </div>
  );
}
