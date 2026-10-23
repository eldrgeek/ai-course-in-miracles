import { useEffect, useId, useRef, useState } from 'react';
import {
  DEVICE_VOICE_DESCRIPTION,
  DEVICE_VOICE_LABEL,
  KEYBOARD_DICTATION_LINE,
  NO_SPEECH_LINE,
  OTHER_VOICE_DESCRIPTION,
  READ_ALOUD_HINT,
  SPEAKER_SAMPLE,
  VOICE_DISCLOSURE,
} from '@/content/voiceCopy';
import { findDeviceVoice, recognitionSupported, synthesisSupported } from '@/lib/browserSpeech';
import { clampRate, RATE_MAX, RATE_MIN, readSpeechPrefs, useSpeechPrefs } from '@/lib/speechPrefs';
import { useDeviceVoices } from '@/lib/useDeviceVoices';
import { usePlaybackState } from '@/lib/usePlaybackState';
import { voiceManager } from '@/lib/voiceManager';
import './voice.css';

const DEVICE_DEFAULT = '';

function HearItButton({ voiceId, label }: { voiceId: string; label: string }) {
  const id = `sample:${voiceId || 'device'}`;
  const state = usePlaybackState(id);
  const active = state === 'pending' || state === 'playing';
  return (
    <button
      type="button"
      className={`voice-btn voice-btn--small${active ? ' voice-btn--on' : ''}`}
      aria-pressed={active}
      aria-label={active ? `Stop the sample of ${label}` : `Hear ${label}`}
      data-testid="voice-sample"
      onClick={() => {
        if (active) {
          voiceManager.stopAll();
          return;
        }
        void voiceManager.speak(id, [SPEAKER_SAMPLE], {
          voice: findDeviceVoice(voiceId || null),
          rate: readSpeechPrefs().speechRate,
        });
      }}
    >
      {active ? 'Stop' : 'Hear it'}
    </button>
  );
}

/** Speaker picker, read-aloud, speed, mute and microphone (VOICE-DESIGN §2, §5, §6). */
export function VoiceSettingsDialog({ onClose }: { onClose: () => void }) {
  const [prefs, update] = useSpeechPrefs();
  const voices = useDeviceVoices();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const canSpeak = synthesisSupported();
  const canListen = recognitionSupported();

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      voiceManager.stopAll();
    };
  }, []);

  const selected = prefs.speakerId ?? DEVICE_DEFAULT;
  // A saved speaker that this device no longer has falls back to the device voice.
  const known = selected === DEVICE_DEFAULT || voices.some((v) => v.id === selected);
  const rows = [
    { id: DEVICE_DEFAULT, label: DEVICE_VOICE_LABEL, description: DEVICE_VOICE_DESCRIPTION },
    ...voices.map((v) => ({ id: v.id, label: v.name, description: `${OTHER_VOICE_DESCRIPTION} (${v.lang})` })),
  ];

  return (
    <div className="voice-dialog-backdrop" role="presentation" onClick={onClose}>
      <div
        className="voice-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="voice-settings"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="voice-dialog__head">
          <h2 id={titleId}>Listening and speaking</h2>
          <button
            ref={closeRef}
            type="button"
            className="voice-btn"
            data-testid="voice-settings-close"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        {canSpeak ? (
          <>
            <label className="voice-toggle">
              <input
                type="checkbox"
                checked={prefs.readAloud}
                data-testid="voice-read-aloud"
                onChange={(e) => update({ readAloud: e.target.checked })}
              />
              <span>
                <span className="voice-toggle__label">Read guided lessons aloud</span>
                <span className="voice-toggle__hint">{READ_ALOUD_HINT}</span>
              </span>
            </label>

            <fieldset className="voice-speakers">
              <legend>Speaker</legend>
              {rows.map((row) => (
                <div key={row.id || 'device'} className="voice-speaker" data-testid="voice-speaker-row">
                  <label className="voice-speaker__pick">
                    <input
                      type="radio"
                      name="voice-speaker"
                      value={row.id}
                      checked={known ? selected === row.id : row.id === DEVICE_DEFAULT}
                      onChange={() => update({ speakerId: row.id || null })}
                    />
                    <span>
                      <span className="voice-speaker__name">{row.label}</span>
                      <span className="voice-speaker__desc">{row.description}</span>
                    </span>
                  </label>
                  <HearItButton voiceId={row.id} label={row.label} />
                </div>
              ))}
            </fieldset>

            <label className="voice-rate">
              <span className="voice-toggle__label">Speed</span>
              <input
                type="range"
                min={RATE_MIN}
                max={RATE_MAX}
                step={0.05}
                value={prefs.speechRate}
                data-testid="voice-rate"
                onChange={(e) => update({ speechRate: clampRate(Number(e.target.value)) })}
              />
              <span className="voice-rate__value">{prefs.speechRate.toFixed(2)}×</span>
            </label>
          </>
        ) : (
          <p data-testid="voice-no-speech">{NO_SPEECH_LINE}</p>
        )}

        <label className="voice-toggle">
          <input
            type="checkbox"
            checked={prefs.muted}
            data-testid="voice-mute"
            onChange={(e) => {
              if (e.target.checked) voiceManager.stopAll();
              update({ muted: e.target.checked });
            }}
          />
          <span>
            <span className="voice-toggle__label">Mute</span>
            <span className="voice-toggle__hint">Stops all speech and closes the microphone. Remembered on this device.</span>
          </span>
        </label>

        <div className="voice-mic-status">
          <span className="voice-toggle__label">Microphone</span>
          {canListen ? (
            prefs.micEnabled ? (
              <button
                type="button"
                className="voice-btn"
                data-testid="voice-mic-withdraw"
                onClick={() => update({ micEnabled: false })}
              >
                Turn off the microphone
              </button>
            ) : (
              <span className="voice-toggle__hint">Off. Use the microphone button by a text box to turn it on.</span>
            )
          ) : (
            <span className="voice-toggle__hint">{KEYBOARD_DICTATION_LINE}</span>
          )}
        </div>

        <div className="voice-dialog__disclosure" data-testid="voice-disclosure">
          {VOICE_DISCLOSURE.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Opens the listening settings. Shown on the lesson card and in the guided run. */
export default function VoiceSettingsButton({ testId = 'voice-settings-open' }: { testId?: string }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="voice-btn"
        aria-haspopup="dialog"
        aria-label="Listening settings"
        data-testid={testId}
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden className="voice-btn__icon">
          <path d="M4 6h16v2H4zM4 16h16v2H4z" />
          <circle cx="15" cy="7" r="2.5" />
          <circle cx="9" cy="17" r="2.5" />
        </svg>
        Voice settings
      </button>
      {open ? (
        <VoiceSettingsDialog
          onClose={() => {
            setOpen(false);
            btnRef.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}
