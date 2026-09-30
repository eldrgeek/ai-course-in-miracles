import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Tooltip from '@/components/Tooltip';
import LessonListNav, { useLessonListFocus } from '@/components/LessonListNav';
import { APP_NAME } from '@/lib/appConfig';

const TOTAL_LESSONS = 50;
const DRAWER_MQ = '(max-width: 860px)';
const ABOUT_COLLAPSE_MQ = '(max-width: 860px)';

type StudyHeaderProps = {
  lessonNumber: number;
};

export default function StudyHeader({ lessonNumber }: StudyHeaderProps) {
  const [listOpen, setListOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState(false);
  const [aboutInDrawer, setAboutInDrawer] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const drawerMq = window.matchMedia(DRAWER_MQ);
    const aboutMq = window.matchMedia(ABOUT_COLLAPSE_MQ);
    const sync = () => {
      setDrawerMode(drawerMq.matches);
      setAboutInDrawer(aboutMq.matches);
    };
    sync();
    drawerMq.addEventListener('change', sync);
    aboutMq.addEventListener('change', sync);
    return () => {
      drawerMq.removeEventListener('change', sync);
      aboutMq.removeEventListener('change', sync);
    };
  }, []);

  const closeList = useCallback(() => setListOpen(false), []);
  useLessonListFocus(listOpen, listRef, toggleRef);

  const prev = lessonNumber > 1 ? lessonNumber - 1 : null;
  const next = lessonNumber < TOTAL_LESSONS ? lessonNumber + 1 : null;

  return (
    <header className="study-top" data-testid="study-header">
      <div className="study-header-inner">
        <div className="study-header-start">
          <Link to="/" className="study-header-app" data-testid="study-header-home">
            {APP_NAME}
          </Link>
          <Tooltip label="Jump to any lesson. Your place is saved when you return home." placement="bottom">
            <button
              ref={toggleRef}
              type="button"
              className="study-header-btn"
              aria-expanded={listOpen}
              aria-controls="study-lesson-list"
              data-testid="lesson-list-toggle"
              onClick={() => setListOpen((v) => !v)}
            >
              Lessons
            </button>
          </Tooltip>
          {!aboutInDrawer ? (
            <Link to="/about" className="study-header-link" data-testid="study-header-about">
              About
            </Link>
          ) : null}
        </div>
        <div className="study-header-end">
          <p className="study-header-position" data-testid="study-header-position">
            Lesson {lessonNumber} of {TOTAL_LESSONS}
          </p>
          <nav
            className="study-header-lesson-nav study-header-lesson-nav--phone"
            aria-label="Lesson navigation"
          >
            {prev ? (
              <Link
                to={`/lesson/${prev}`}
                className="study-header-arrow"
                aria-label="Previous lesson"
                data-testid="study-header-prev"
              >
                ←
              </Link>
            ) : (
              <span className="study-header-arrow study-header-arrow--disabled" aria-hidden="true">
                ←
              </span>
            )}
            {next ? (
              <Link
                to={`/lesson/${next}`}
                className="study-header-arrow"
                aria-label="Next lesson"
                data-testid="study-header-next"
              >
                →
              </Link>
            ) : (
              <span className="study-header-arrow study-header-arrow--disabled" aria-hidden="true">
                →
              </span>
            )}
          </nav>
        </div>
      </div>
      <LessonListNav
        open={listOpen}
        currentLesson={lessonNumber}
        drawerMode={drawerMode}
        showAboutInList={aboutInDrawer}
        onClose={closeList}
        listRef={listRef}
      />
    </header>
  );
}
