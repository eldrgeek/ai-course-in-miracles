import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Tooltip from '@/components/Tooltip';
import { useAuth } from '@/features/auth/AuthProvider';
import { userDisplayLabel } from '@/lib/displayUser';

export default function AccountMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || buttonRef.current?.contains(t)) return;
      close();
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open, close]);

  if (!user) return null;

  const label = userDisplayLabel(user);

  return (
    <div className="study-account-menu">
      <Tooltip label="Your account: practice history, sign out." placement="bottom">
        <button
          ref={buttonRef}
          type="button"
          className="study-header-btn study-account-menu__trigger"
          aria-expanded={open}
          aria-haspopup="menu"
          aria-controls={menuId}
          data-testid="account-menu-trigger"
          onClick={() => setOpen((v) => !v)}
        >
          {label}
        </button>
      </Tooltip>
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          className="study-account-menu__panel"
          data-testid="account-menu-panel"
        >
          <Link
            to="/practice"
            role="menuitem"
            className="study-account-menu__item"
            data-testid="account-menu-practice"
            onClick={close}
          >
            My practice
          </Link>
          <button
            type="button"
            role="menuitem"
            className="study-account-menu__item"
            data-testid="account-menu-sign-out"
            onClick={() => {
              close();
              void signOut();
            }}
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
