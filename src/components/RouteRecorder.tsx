import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { recordLastLocation } from '@/lib/lastLocation';

// SOMA-APP-STANDARD §12 — "resume where you left off." Two halves:
//  1. Record: on every route change while signed in, upsert last_location
//     (fire-and-forget, never blocks navigation).
//  2. Resume: once, right after a sign-in event produces a resumePath
//     (AuthProvider fetches it), redirect there instead of leaving the user
//     on whatever page the magic link happened to land on. Only fires once
//     per resumePath value so it doesn't fight normal in-app navigation
//     afterward.
export default function RouteRecorder() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, resumePath } = useAuth();

  useEffect(() => {
    if (!user) return;
    if (location.pathname === '/sign-in') return; // never persist the sign-in page itself
    void recordLastLocation({ path: location.pathname });
  }, [user, location.pathname]);

  useEffect(() => {
    if (!resumePath) return;
    if (resumePath === location.pathname) return;
    navigate(resumePath, { replace: true });
    // Intentionally not depending on `navigate`/`location.pathname` beyond
    // mount-of-value: this should fire once per resumePath, not loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumePath]);

  return null;
}
