// Voice in and out, with the browser's own speech engines (no key, no cost).
// Dictation uses SpeechRecognition where the browser has it (Chrome, Edge,
// Safari); read-aloud uses speechSynthesis, which every current browser has.

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

function recognitionCtor(): (new () => Recognition) | null {
  const w = globalThis as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => Recognition) | null;
}

export function canListen(): boolean {
  return recognitionCtor() !== null;
}

export function canSpeak(): boolean {
  return typeof globalThis.speechSynthesis !== 'undefined';
}

export type ListenHandle = { stop: () => void };

/** Listen for one utterance. `onText` gets interim text; `onFinal` the result ('' if nothing was heard). */
export function listen(opts: {
  onText: (text: string) => void;
  onFinal: (text: string) => void;
  onError?: (error: string) => void;
}): ListenHandle | null {
  const Ctor = recognitionCtor();
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = navigator.language || 'en-US';
  rec.interimResults = true;
  rec.continuous = false;
  let finalText = '';
  let latest = '';
  rec.onresult = (e) => {
    let interim = '';
    for (let i = 0; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    latest = (finalText + interim).trim();
    opts.onText(latest);
  };
  rec.onerror = (e) => opts.onError?.(e.error);
  rec.onend = () => opts.onFinal((finalText || latest).trim());
  rec.start();
  return { stop: () => rec.stop() };
}

function pickVoice(prefer?: RegExp): SpeechSynthesisVoice | undefined {
  const voices = globalThis.speechSynthesis?.getVoices() ?? [];
  const lang = (navigator.language || 'en').slice(0, 2);
  const mine = voices.filter((v) => v.lang.startsWith(lang));
  const pool = mine.length ? mine : voices;
  const preferred = prefer ? pool.filter((v) => prefer.test(v.name)) : [];
  if (preferred.length) return preferred.find((v) => /natural|neural|premium|enhanced/i.test(v.name)) ?? preferred[0];
  return (
    pool.find((v) => /natural|neural|samantha|serena|google uk english female|aria|jenny/i.test(v.name)) ??
    pool.find((v) => v.localService) ??
    pool[0]
  );
}

/** Speak text; resolves when done or stopped. */
export function speak(text: string, prefer?: RegExp): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak()) return resolve();
    const synth = globalThis.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[“”]/g, ''));
    const v = pickVoice(prefer);
    if (v) u.voice = v;
    u.rate = 0.95;
    u.pitch = 1;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    synth.speak(u);
  });
}

export function stopSpeaking(): void {
  if (canSpeak()) globalThis.speechSynthesis.cancel();
}
