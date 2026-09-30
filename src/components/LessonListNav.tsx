import { useEffect, useId, useRef, type RefObject } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Tooltip from '@/components/Tooltip';
import AccountMenu from '@/components/AccountMenu';
import { useAuth } from '@/features/auth/AuthProvider';
import { getAllLessons } from '@/lib/lessonsData';

type LessonListNavProps = {
  open: boolean;
  currentLesson: number;
  drawerMode: boolean;
  showAboutInList: boolean;
  onClose: () => void;
  listRef: RefObject<HTMLDivElement | null>;
};

export default function LessonListNav({
  open,
  currentLesson,
  drawerMode,
  showAboutInList,
  onClose,
  listRef,
}: LessonListNavProps) {
  const titleId = useId();
  const lessons = getAllLessons();
  const { user } = useAuth();
  const location = useLocation();
  const signInNext = encodeURIComponent(location.pathname);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        className="study-lesson-list-backdrop"
        aria-label="Close lesson list"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={listRef}
        id="study-lesson-list"
        className={`study-lesson-list${drawerMode ? ' study-lesson-list--drawer' : ' study-lesson-list--popover'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <p id={titleId} className="study-lesson-list__title">
          All lessons
        </p>
        <div className="study-lesson-list__scroll">
          <nav aria-label="Lessons">
            <ol className="study-lesson-list__items">
              {lessons.map((l) => (
                <li key={l.lesson}>
                  <Link
                    to={`/lesson/${l.lesson}`}
                    className="study-lesson-list__link"
                    aria-current={l.lesson === currentLesson ? 'page' : undefined}
                    onClick={onClose}
                  >
                    <span className="study-lesson-list__num">{l.lesson}.</span>
                    <span className="study-lesson-list__name">{l.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        </div>
        {showAboutInList || drawerMode ? (
          <div className="study-lesson-list__footer study-lesson-list__footer--stack">
            {showAboutInList ? (
              <Link to="/about" className="study-header-link" onClick={onClose}>
                About
              </Link>
            ) : null}
            {drawerMode && !user ? (
              <Tooltip label="Sign in to save your place, scores, and daily lesson email." placement="top">
                <Link
                  to={`/sign-in?next=${signInNext}`}
                  className="study-header-link"
                  data-testid="lesson-drawer-sign-in"
                  onClick={onClose}
                >
                  Sign in
                </Link>
              </Tooltip>
            ) : null}
            {drawerMode && user ? (
              <div className="study-lesson-list__account" onClick={onClose}>
                <AccountMenu />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}

export function useLessonListFocus(
  open: boolean,
  listRef: RefObject<HTMLDivElement | null>,
  toggleRef: RefObject<HTMLButtonElement | null>,
) {
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) {
      const first = listRef.current?.querySelector<HTMLElement>('a, button');
      first?.focus();
    }
    if (!open && wasOpen.current) {
      toggleRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open, listRef, toggleRef]);
}
