import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { APP_NAME } from '@/lib/appConfig';
import { useFeedbackArea } from '@/lib/useFeedbackArea';
import HostPair from '@/components/HostPair';

export default function Home() {
  const { user, signOut } = useAuth();
  useFeedbackArea('home'); // §8: labels feedback submitted from this page

  return (
    <div className="mx-auto max-w-3xl p-8 text-white">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{APP_NAME}</h1>
        {user ? (
          <div className="flex items-center gap-3 text-sm text-white/70">
            <span>{user.email}</span>
            <Link to="/admin" className="underline">
              Admin
            </Link>
            <Link to="/agents" className="underline">
              AI partners
            </Link>
            <button onClick={() => void signOut()} className="underline">
              Sign out
            </button>
          </div>
        ) : (
          <Link to="/sign-in" className="text-sm underline">
            Sign in
          </Link>
        )}
      </header>

      <p className="mb-6 text-white/70">
        A fellow-student guide for workbook lessons 1–50 — paraphrased practice in our own words, with
        links to the canonical text at acim.org.
      </p>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/60">
          Host pair (§1 / §6)
        </h2>
        <HostPair />
      </section>
    </div>
  );
}
