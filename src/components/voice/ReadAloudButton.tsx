import { synthesisSupported } from '@/lib/browserSpeech';
import { speakWithPrefs } from '@/lib/speak';
import { useSpeechPrefs } from '@/lib/speechPrefs';
import { usePlaybackState } from '@/lib/usePlaybackState';
import { voiceManager } from '@/lib/voiceManager';
import './voice.css';

type Props = {
  id: string;
  sentences: string[];
  /** Called just before speech starts, e.g. to show text that is hidden. */
  onStart?: () => void;
  testId?: string;
};

/** Play/stop for one piece of text. One thing speaks at a time (voiceManager). */
export default function ReadAloudButton({ id, sentences, onStart, testId = 'read-aloud' }: Props) {
  const state = usePlaybackState(id);
  const [prefs, update] = useSpeechPrefs();
  if (!synthesisSupported() || sentences.length === 0) return null;

  if (prefs.muted) {
    return (
      <button
        type="button"
        className="voice-btn"
        data-testid={`${testId}-muted`}
        onClick={() => update({ muted: false })}
      >
        Turn sound on
      </button>
    );
  }

  const active = state === 'pending' || state === 'playing';
  return (
    <button
      type="button"
      className={`voice-btn${active ? ' voice-btn--on' : ''}`}
      aria-pressed={active}
      data-testid={testId}
      data-state={state}
      onClick={() => {
        if (active) {
          voiceManager.stopAll();
          return;
        }
        onStart?.();
        void speakWithPrefs(id, sentences);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="voice-btn__icon">
        {active ? (
          <rect x="7" y="7" width="10" height="10" rx="1.5" />
        ) : (
          <path d="M4 10v4h4l5 4V6L8 10H4zm12.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z" />
        )}
      </svg>
      {active ? 'Stop' : state === 'error' ? 'Listen again' : 'Listen'}
    </button>
  );
}
