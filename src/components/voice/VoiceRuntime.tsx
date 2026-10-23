import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { voiceManager } from '@/lib/voiceManager';

/**
 * App-wide barge-in (VOICE-DESIGN §3): Escape or typing stops speech at once,
 * and so does leaving the page. Escape that stops speech does nothing else.
 */
export default function VoiceRuntime() {
  const location = useLocation();

  useEffect(() => {
    voiceManager.stopAll();
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!voiceManager.activeId()) return;
      if (e.key === 'Escape') {
        voiceManager.stopAll();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable);
      if (typing && (e.key.length === 1 || e.key === 'Backspace')) voiceManager.stopAll();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  return null;
}
