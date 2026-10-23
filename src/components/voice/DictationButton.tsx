import { useEffect, useId, useRef, useState } from 'react';
import { KEYBOARD_DICTATION_LINE, MIC_CONSENT_LINE, VOICE_DISCLOSURE } from '@/content/voiceCopy';
import { recognitionCtor, type SpeechRecognitionLike } from '@/lib/browserSpeech';
import { useMicDeclined, useSpeechPrefs } from '@/lib/speechPrefs';
import { voiceManager } from '@/lib/voiceManager';
import './voice.css';

type Props = {
  /** Receives each finished phrase; the caller appends it to its text box for editing. */
  onText: (text: string) => void;
  testId?: string;
  /** Where the keyboard-dictation line goes when there is no mic: 'inline' or 'none'. */
  fallback?: 'inline' | 'none';
};

/**
 * Microphone for a text box (VOICE-DESIGN §1 Listening, §5). The app asks first
 * in its own words; the browser prompt follows only after "Turn on the
 * microphone". Words land in the box and nothing is sent until the student sends.
 */
export default function DictationButton({ onText, testId = 'dictate', fallback = 'inline' }: Props) {
  const [prefs, update] = useSpeechPrefs();
  const [declined, setDeclined] = useMicDeclined();
  const [listening, setListening] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const titleId = useId();
  const Ctor = recognitionCtor();

  const stop = () => {
    recRef.current?.stop();
  };

  useEffect(() => {
    if (prefs.muted || !prefs.micEnabled) recRef.current?.abort();
  }, [prefs.muted, prefs.micEnabled]);

  useEffect(() => () => recRef.current?.abort(), []);

  useEffect(() => {
    if (!askOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setAskOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [askOpen]);

  const start = () => {
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = document.documentElement.lang || 'en-US';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal && r[0]?.transcript.trim()) onTextRef.current(r[0].transcript.trim());
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        update({ micEnabled: false });
        setDeclined(true);
      }
    };
    const ended = () => {
      recRef.current = null;
      setListening(false);
      voiceManager.setListening(false);
    };
    rec.onend = ended;
    recRef.current = rec;
    voiceManager.setListening(true);
    setListening(true);
    try {
      rec.start();
    } catch {
      ended();
    }
  };

  if (!Ctor || declined) {
    return fallback === 'inline' ? (
      <p className="voice-dictation-hint" data-testid={`${testId}-fallback`}>
        {KEYBOARD_DICTATION_LINE}
      </p>
    ) : null;
  }

  return (
    <>
      <button
        type="button"
        className={`voice-mic${listening ? ' voice-mic--on' : ''}`}
        aria-pressed={listening}
        aria-label={listening ? 'Stop listening' : 'Speak instead of typing'}
        data-testid={testId}
        onClick={() => {
          if (listening) return stop();
          if (prefs.muted) update({ muted: false });
          if (prefs.micEnabled) return start();
          setAskOpen(true);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1a7 7 0 0 0 6-6.9h-2z" />
        </svg>
      </button>
      {listening ? (
        <span className="voice-listening" role="status" data-testid={`${testId}-listening`}>
          Listening
        </span>
      ) : null}
      {askOpen ? (
        <div className="voice-dialog-backdrop" role="presentation">
          <div
            className="voice-dialog voice-dialog--small"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            data-testid={`${testId}-consent`}
          >
            <h2 id={titleId}>Use the microphone?</h2>
            <p>{MIC_CONSENT_LINE}</p>
            <div className="voice-dialog__disclosure">
              {VOICE_DISCLOSURE.slice(0, 2).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <div className="voice-dialog__actions">
              <button
                type="button"
                className="voice-btn voice-btn--primary"
                data-testid={`${testId}-consent-yes`}
                autoFocus
                onClick={() => {
                  setAskOpen(false);
                  update({ micEnabled: true });
                  start();
                }}
              >
                Turn on the microphone
              </button>
              <button
                type="button"
                className="voice-btn"
                data-testid={`${testId}-consent-no`}
                onClick={() => {
                  setAskOpen(false);
                  setDeclined(true);
                }}
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
