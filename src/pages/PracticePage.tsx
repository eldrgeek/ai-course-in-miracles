import { Navigate, useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { APP_NAME } from '@/lib/appConfig';
import { useFeedbackArea } from '@/lib/useFeedbackArea';
import '@/features/study/study-layout.css';

export default function PracticePage() {
  useFeedbackArea('about');
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="study-root study-root--about" data-testid="practice-page">
        <p className="study-about-p">Loading…</p>
      </div>
    );
  }

  if (!user) {
    const next = encodeURIComponent(location.pathname);
    return <Navigate to={`/sign-in?next=${next}`} replace />;
  }

  return (
    <div className="study-root study-root--about" data-testid="practice-page">
      <header className="study-top study-top--simple">
        <div className="study-header-inner">
          <Link to="/" className="study-header-app">
            {APP_NAME}
          </Link>
          <Link to="/" className="study-header-link">
            Back to study
          </Link>
        </div>
      </header>
      <main className="study-about-main">
        <h1 className="study-about-title">My practice</h1>
        <p className="study-about-p">
          This page will list when you have used lesson ideas in real life. It is coming in the next
          build step.
        </p>
        <p className="study-about-p">
          <Link to="/" className="study-header-link">
            Return to your lesson
          </Link>
        </p>
      </main>
    </div>
  );
}
