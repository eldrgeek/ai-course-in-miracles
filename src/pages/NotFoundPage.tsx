import { Link } from 'react-router-dom';
import { APP_NAME } from '@/lib/appConfig';
import { useFeedbackArea } from '@/lib/useFeedbackArea';
import '@/features/study/study-layout.css';

export default function NotFoundPage() {
  useFeedbackArea('not-found');

  return (
    <div className="study-root study-root--about" data-testid="not-found-page">
      <header className="study-top study-top--simple">
        <div className="study-header-inner">
          <Link to="/" className="study-header-app">
            {APP_NAME}
          </Link>
        </div>
      </header>
      <main className="study-about-main">
        <h1 className="study-about-title">Page not found</h1>
        <p className="study-about-p">That link does not match a page in this preview.</p>
        <p className="study-about-p">
          <Link to="/" className="study-header-link">
            Home
          </Link>
          {' · '}
          <Link to="/lesson/1" className="study-header-link" data-testid="not-found-lessons-link">
            All lessons
          </Link>
        </p>
      </main>
    </div>
  );
}
