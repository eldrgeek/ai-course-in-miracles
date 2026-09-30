import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Tooltip from '@/components/Tooltip';
import AccountMenu from '@/components/AccountMenu';
import LessonListNav, { useLessonListFocus } from '@/components/LessonListNav';
import { useAuth } from '@/features/auth/AuthProvider';
import { APP_NAME } from '@/lib/appConfig';

const TOTAL_LESSONS = 50;
const DRAWER_MQ = '(max-width: 860px)';
const ABOUT_COLLAPSE_MQ = '(max-width: 860px)';

type StudyHeaderProps = {
  lessonNumber: number;
};

export default function StudyHeader({ lessonNumber }: StudyHeaderProps) {
  const { user } = useAuth();
  const location = useLocation();
  const signInNext = encodeURIComponent(location.pathname);
  const [listOpen, setListOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState(false);
  const [aboutInDrawer, setAboutInDrawer] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const headerInnerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    const inner = headerInnerRef.current;
    if (!header || !inner) return;
    const syncHeight = () => {
      const headerEl = headerRef.current;
      const innerEl = headerInnerRef.current;
      if (!headerEl || !innerEl) return;
      const cs = getComputedStyle(headerEl);
      const padY =
        Number.parseFloat(cs.paddingTop) + Number.parseFloat(cs.paddingBottom);
      const toolbarHeight = innerEl.getBoundingClientRect().height + padY;
      headerEl.style.setProperty('--study-top-height', `${toolbarHeight}px`);
      headerEl.style.setProperty('--study-drawer-top', `${toolbarHeight}px`);
      const shell = headerEl.closest('.study-shell');
      if (shell instanceof HTMLElement) {
        shell.style.setProperty('--study-top-height', `${toolbarHeight}px`);
      }
    };
    syncHeight();
    const ro = new ResizeObserver(syncHeight);
    ro.observe(inner);
    ro.observe(header);
    return () => ro.disconnect();
  }, [drawerMode, listOpen, lessonNumber]);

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
    <header ref={headerRef} className="study-top" data-testid="study-header">
      <div ref={headerInnerRef} className="study-header-inner">
        <div className="study-header-row study-header-row--brand">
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
          {!aboutInDrawer && !user ? (
            <Tooltip label="Sign in to save your place, scores, and daily lesson email." placement="bottom">
              <Link
                to={`/sign-in?next=${signInNext}`}
                className="study-header-link"
                data-testid="study-header-sign-in"
              >
                Sign in
              </Link>
            </Tooltip>
          ) : null}
          {user && !aboutInDrawer ? <AccountMenu /> : null}
        </div>
        <div className="study-header-row study-header-row--controls">
          <p className="study-header-position" data-testid="study-header-position">
            Lesson {lessonNumber}
            <span className="study-header-position__of"> of {TOTAL_LESSONS}</span>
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
