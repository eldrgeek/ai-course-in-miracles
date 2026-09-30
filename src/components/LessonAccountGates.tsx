import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';

type GateId = 'score' | 'used' | 'email';

const GATES: { id: GateId; label: string; prompt: string }[] = [
  {
    id: 'score',
    label: 'Score this lesson',
    prompt: 'Sign in to score this lesson.',
  },
  {
    id: 'used',
    label: 'I used this',
    prompt: 'Sign in to record that you used this.',
  },
  {
    id: 'email',
    label: 'Email me a lesson each day',
    prompt: 'Sign in to get a lesson by email each day.',
  },
];

function signInHref(pathname: string, prompt: string): string {
  const next = encodeURIComponent(pathname);
  const p = encodeURIComponent(prompt);
  return `/sign-in?next=${next}&prompt=${p}`;
}

export default function LessonAccountGates() {
  const { user } = useAuth();
  const location = useLocation();
  const [openGate, setOpenGate] = useState<GateId | null>(null);

  const path = location.pathname;

  return (
    <section
      className="lesson-card__gates"
      aria-label="Your practice"
      data-testid="lesson-account-gates"
    >
      <h2 className="lesson-card__label">Your practice</h2>
      <ul className="lesson-card__gates-list">
        {GATES.map((gate) => (
          <li key={gate.id}>
            {user ? (
              <>
                <button
                  type="button"
                  className="lesson-card__gate-btn"
                  data-testid={`lesson-gate-${gate.id}`}
                  aria-expanded={openGate === gate.id}
                  onClick={() => setOpenGate((g) => (g === gate.id ? null : gate.id))}
                >
                  {gate.label}
                </button>
                {openGate === gate.id ? (
                  <p className="lesson-card__gate-panel" data-testid={`lesson-gate-panel-${gate.id}`}>
                    Coming next
                  </p>
                ) : null}
              </>
            ) : (
              <Link
                to={signInHref(path, gate.prompt)}
                className="lesson-card__gate-btn"
                data-testid={`lesson-gate-${gate.id}`}
              >
                {gate.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
