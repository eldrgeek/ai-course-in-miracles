import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Tooltip from '@/components/Tooltip';
import { useAuth } from './AuthProvider';
import { APP_NAME } from '@/lib/appConfig';
import { userDisplayLabel } from '@/lib/displayUser';
import { useFeedbackArea } from '@/lib/useFeedbackArea';
import { safeNextPath } from '@/lib/safeNextPath';
import '@/features/study/study-layout.css';

function readOAuthRedirectError(): string | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return null;
  const params = new URLSearchParams(hash);
  const err = params.get('error_description') ?? params.get('error');
  if (!err) return null;
  if (/redirect|url|site/i.test(err)) {
    return 'This preview is not registered for sign-in yet. Use localhost to test with an account.';
  }
  return err;
}

export default function SignIn() {
  useFeedbackArea('about');
  const { signInWithEmail, signInWithGoogle, user, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const nextPath = safeNextPath(searchParams.get('next'), '/');
  const prompt = searchParams.get('prompt')?.trim() ?? '';

  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redirectNotice] = useState(() => readOAuthRedirectError());

  async function handleGoogle() {
    setError(null);
    try {
      await signInWithGoogle(nextPath);
    } catch {
      setError('Could not start Google sign-in. Try again or use email.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError(null);
    const { error: err } = await signInWithEmail(email.trim(), nextPath);
    setBusy(false);
    if (err) {
      if (/redirect|url|site/i.test(err)) {
        setError(
          'This preview is not registered for sign-in yet. Use localhost to test with an account.',
        );
      } else {
        setError('We could not send that link. Check the address and try again.');
      }
      return;
    }
    setSent(true);
  }

  if (loading) {
    return (
      <div className="study-root study-root--about" data-testid="sign-in-page">
        <p className="study-about-p">Loading…</p>
      </div>
    );
  }

  if (user) {
    const who = userDisplayLabel(user);
    const lessonLink = nextPath.startsWith('/lesson/') ? nextPath : '/';
    return (
      <div className="study-root study-root--about" data-testid="sign-in-page">
        <header className="study-top study-top--simple">
          <div className="study-header-inner">
            <Link to="/" className="study-header-app">{APP_NAME}</Link>
          </div>
        </header>
        <main className="study-about-main sign-in-main">
          <h1 className="study-about-title">You are signed in</h1>
          <p className="study-about-p">
            Signed in as <span className="sign-in-emphasis">{who}</span>.
          </p>
          <p className="study-about-p">
            <Link to={lessonLink} className="study-header-link" data-testid="sign-in-continue-lesson">
              Continue to your lesson
            </Link>
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="study-root study-root--about" data-testid="sign-in-page">
      <header className="study-top study-top--simple">
        <div className="study-header-inner">
          <Link to="/" className="study-header-app">{APP_NAME}</Link>
        </div>
      </header>
      <main className="study-about-main sign-in-main">
        <h1 className="study-about-title">Sign in</h1>
        <p className="study-about-p">
          An account keeps your place in the course, sends your daily lesson, and saves your scores
          and notes. The lessons are open to read without one.
        </p>
        {prompt ? (
          <p className="study-about-p sign-in-prompt" data-testid="sign-in-prompt">{prompt}</p>
        ) : null}
        {redirectNotice ? (
          <p className="study-about-p sign-in-error" role="alert">{redirectNotice}</p>
        ) : null}

        {sent ? (
          <p className="study-about-p" data-testid="sign-in-sent">
            Check your email at <span className="sign-in-emphasis">{email}</span> for a sign-in link.
          </p>
        ) : (
          <>
            <div className="sign-in-btn-wrap">
            <Tooltip label="Sign in with your Google account." placement="bottom">
              <button
                type="button"
                className="sign-in-btn sign-in-btn--primary"
                data-testid="sign-in-google"
                disabled={busy}
                onClick={() => void handleGoogle()}
              >
                Continue with Google
              </button>
            </Tooltip>
            </div>

            <form onSubmit={handleSubmit} className="sign-in-form">
              <label className="sign-in-label" htmlFor="sign-in-email">
                Email
              </label>
              <Tooltip label="We email you a one-time sign-in link. No password needed." placement="bottom">
                <input
                  id="sign-in-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="sign-in-input"
                  data-testid="sign-in-email"
                />
              </Tooltip>
              <button
                type="submit"
                className="sign-in-btn"
                disabled={busy}
                data-testid="sign-in-email-submit"
              >
                {busy ? 'Sending…' : 'Email me a sign-in link'}
              </button>
            </form>
          </>
        )}

        {error ? (
          <div className="sign-in-error-block" role="alert" data-testid="sign-in-error">
            <p className="study-about-p sign-in-error">{error}</p>
            <button
              type="button"
              className="study-header-link sign-in-retry"
              onClick={() => {
                setError(null);
                setSent(false);
              }}
            >
              Try again
            </button>
          </div>
        ) : null}
      </main>
    </div>
  );
}
