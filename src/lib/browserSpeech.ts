// Browser speech: support detection and the device's voice list (VOICE-DESIGN
// §1 Tier A). No key, no network call from this app.

export type DeviceVoice = { id: string; name: string; lang: string; local: boolean };

type RecognitionCtor = new () => SpeechRecognitionLike;

export type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

export function synthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function recognitionSupported(): boolean {
  return recognitionCtor() !== null;
}

/** English voices first, then the rest; the browser's default is first among equals. */
export function listDeviceVoices(): DeviceVoice[] {
  if (!synthesisSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  const english = voices.filter((v) => /^en\b/i.test(v.lang));
  const pool = english.length ? english : voices;
  return pool
    .slice()
    .sort((a, b) => Number(b.default) - Number(a.default) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name))
    .map((v) => ({ id: v.voiceURI || v.name, name: v.name, lang: v.lang, local: v.localService }));
}

export function findDeviceVoice(id: string | null): SpeechSynthesisVoice | null {
  if (!id || !synthesisSupported()) return null;
  return window.speechSynthesis.getVoices().find((v) => (v.voiceURI || v.name) === id) ?? null;
}
