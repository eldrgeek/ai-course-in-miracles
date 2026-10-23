import { useCallback, useEffect, useState } from 'react';

// Listening and speaking preferences (VOICE-DESIGN §2). Kept in localStorage
// beside `acim-lesson-voice` until the profile table exists. The speaker is
// separate from the teaching voice: any wording can be read by any speaker.

export const SPEECH_PREFS_STORAGE_KEY = 'acim-speech-prefs';
const MIC_DECLINED_SESSION_KEY = 'acim-mic-declined';
const CHANGE_EVENT = 'acim-speech-prefs-change';

export const RATE_MIN = 0.8;
export const RATE_MAX = 1.3;

export type SpeechPrefs = {
  /** Speak each step of a guided run as it opens. Off by default. */
  readAloud: boolean;
  /** Device voice id (voiceURI), or null for this device's own default voice. */
  speakerId: string | null;
  speechRate: number;
  /** The student turned the microphone on after reading the disclosure. */
  micEnabled: boolean;
  /** One switch that stops speech, closes the mic, and is remembered. */
  muted: boolean;
};

export const DEFAULT_SPEECH_PREFS: SpeechPrefs = {
  readAloud: false,
  speakerId: null,
  speechRate: 1,
  micEnabled: false,
  muted: false,
};

export function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1;
  return Math.min(RATE_MAX, Math.max(RATE_MIN, Math.round(rate * 20) / 20));
}

export function parseSpeechPrefs(raw: string | null): SpeechPrefs {
  if (!raw) return { ...DEFAULT_SPEECH_PREFS };
  try {
    const v = JSON.parse(raw) as Partial<SpeechPrefs>;
    return {
      readAloud: v.readAloud === true,
      speakerId: typeof v.speakerId === 'string' && v.speakerId ? v.speakerId : null,
      speechRate: clampRate(typeof v.speechRate === 'number' ? v.speechRate : 1),
      micEnabled: v.micEnabled === true,
      muted: v.muted === true,
    };
  } catch {
    return { ...DEFAULT_SPEECH_PREFS };
  }
}

export function readSpeechPrefs(): SpeechPrefs {
  try {
    return parseSpeechPrefs(localStorage.getItem(SPEECH_PREFS_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_SPEECH_PREFS };
  }
}

export function writeSpeechPrefs(prefs: SpeechPrefs): void {
  try {
    localStorage.setItem(SPEECH_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* private mode or blocked storage */
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function readMicDeclined(): boolean {
  try {
    return sessionStorage.getItem(MIC_DECLINED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeMicDeclined(declined: boolean): void {
  try {
    if (declined) sessionStorage.setItem(MIC_DECLINED_SESSION_KEY, '1');
    else sessionStorage.removeItem(MIC_DECLINED_SESSION_KEY);
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Live preferences shared by every voice control on the page. */
export function useSpeechPrefs(): [SpeechPrefs, (patch: Partial<SpeechPrefs>) => void] {
  const [prefs, setPrefs] = useState<SpeechPrefs>(() => readSpeechPrefs());
  useEffect(() => {
    const sync = () => setPrefs(readSpeechPrefs());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const update = useCallback((patch: Partial<SpeechPrefs>) => {
    writeSpeechPrefs({ ...readSpeechPrefs(), ...patch });
  }, []);
  return [prefs, update];
}

export function useMicDeclined(): [boolean, (declined: boolean) => void] {
  const [declined, setDeclined] = useState(() => readMicDeclined());
  useEffect(() => {
    const sync = () => setDeclined(readMicDeclined());
    window.addEventListener(CHANGE_EVENT, sync);
    return () => window.removeEventListener(CHANGE_EVENT, sync);
  }, []);
  return [declined, writeMicDeclined];
}
