import { Navigate, useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLearnerStore } from '@/data/useLearnerStore';
import { APP_NAME } from '@/lib/appConfig';
import { useFeedbackArea } from '@/lib/useFeedbackArea';
import '@/features/study/study-layout.css';

export default function PracticePage() {
  useFeedbackArea('about');
  const { user, loading } = useAuth();
  const store = useLearnerStore();
  const location = useLocation();
  const entries = store.listPracticeEntries();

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
        {entries.length === 0 ? (
          <p className="study-about-p">No entries yet. Use I used this on a lesson when you try an idea outside the lesson.</p>
        ) : (
          <ul className="study-about-p" data-testid="practice-entry-list">
            {entries.map((e) => (
              <li key={e.id}>
                Lesson {e.lessonNumber}: {e.whatHappened || '(no description)'}
              </li>
            ))}
          </ul>
        )}
        <p className="study-about-p">
          <Link to="/" className="study-header-link">
            Return to your lesson
          </Link>
        </p>
      </main>
    </div>
  );
}
