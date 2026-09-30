import { Link } from 'react-router-dom';
import { ABOUT_PARAGRAPHS } from '@/content/about';
import { APP_NAME } from '@/lib/appConfig';
import { useFeedbackArea } from '@/lib/useFeedbackArea';
import '@/features/study/study-layout.css';

export default function AboutPage() {
  useFeedbackArea('about');

  return (
    <div className="study-root study-root--about" data-testid="about-page">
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
        <h1 className="study-about-title">About</h1>
        {ABOUT_PARAGRAPHS.map((block, i) => (
          <p key={i} className="study-about-p">
            {block.text}{' '}
            {block.href ? (
              <a href={block.href} data-testid="about-canonical-link">
                {block.linkLabel ?? block.href}
              </a>
            ) : null}
          </p>
        ))}
        <p className="study-about-p">
          <Link to="/" className="study-header-link">
            Open the study chat
          </Link>
        </p>
      </main>
    </div>
  );
}
