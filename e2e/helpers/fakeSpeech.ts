import type { Page } from '@playwright/test';

/**
 * Replaces browser speech with a recorder so tests can count what is spoken,
 * by which voice, and how many utterances overlap. Each utterance "plays" for
 * `msPerUtterance`. Recognition answers with `transcript` after a short delay.
 */
export async function installFakeSpeech(
  page: Page,
  opts: { msPerUtterance?: number; recognition?: boolean; transcript?: string; recognitionMs?: number } = {},
): Promise<void> {
  await page.addInitScript(
    ({ ms, recognition, transcript, recognitionMs }) => {
      type U = {
        text: string;
        voice: { voiceURI: string; name: string; lang: string } | null;
        rate: number;
        lang: string;
        onstart: (() => void) | null;
        onend: (() => void) | null;
        onerror: ((e: { error: string }) => void) | null;
      };
      const voices = [
        { voiceURI: 'fake-default', name: 'Default Voice', lang: 'en-US', localService: true, default: true },
        { voiceURI: 'fake-warm', name: 'Warm Voice', lang: 'en-GB', localService: true, default: false },
        { voiceURI: 'fake-plain', name: 'Plain Voice', lang: 'en-US', localService: false, default: false },
      ];
      const rec = {
        log: [] as { text: string; voice: string | null; rate: number; at: number }[],
        active: 0,
        maxActive: 0,
        cancels: 0,
      };
      (window as unknown as { __speech: typeof rec }).__speech = rec;
      let queue: U[] = [];
      let current: U | null = null;
      let timer: number | undefined;
      const next = () => {
        if (current || queue.length === 0) return;
        current = queue.shift()!;
        const u = current;
        rec.active += 1;
        rec.maxActive = Math.max(rec.maxActive, rec.active);
        rec.log.push({ text: u.text, voice: u.voice?.voiceURI ?? null, rate: u.rate, at: Date.now() });
        u.onstart?.();
        timer = window.setTimeout(() => {
          if (current !== u) return;
          current = null;
          rec.active -= 1;
          u.onend?.();
          next();
        }, ms);
      };
      const synth = {
        get speaking() {
          return current !== null;
        },
        get pending() {
          return queue.length > 0;
        },
        paused: false,
        getVoices: () => voices,
        speak(u: U) {
          queue.push(u);
          window.setTimeout(next, 0);
        },
        cancel() {
          rec.cancels += 1;
          const dropped = queue;
          queue = [];
          window.clearTimeout(timer);
          if (current) {
            const u = current;
            current = null;
            rec.active -= 1;
            u.onerror?.({ error: 'interrupted' });
          }
          dropped.forEach((u) => u.onerror?.({ error: 'canceled' }));
        },
        pause() {},
        resume() {},
        addEventListener() {},
        removeEventListener() {},
      };
      Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
      class FakeUtterance {
        text: string;
        voice = null;
        rate = 1;
        lang = '';
        onstart = null;
        onend = null;
        onerror = null;
        constructor(text: string) {
          this.text = text;
        }
      }
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtterance, configurable: true });

      class FakeRecognition {
        lang = 'en-US';
        continuous = false;
        interimResults = false;
        onresult: ((e: unknown) => void) | null = null;
        onerror: ((e: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        private t: number | undefined;
        start() {
          (window as unknown as { __micStarts: number }).__micStarts =
            ((window as unknown as { __micStarts?: number }).__micStarts ?? 0) + 1;
          this.t = window.setTimeout(() => {
            const result = Object.assign([{ transcript }], { isFinal: true });
            this.onresult?.({ resultIndex: 0, results: [result] });
            this.onend?.();
          }, recognitionMs);
        }
        stop() {
          window.clearTimeout(this.t);
          this.onend?.();
        }
        abort() {
          this.stop();
        }
      }
      const ctor = recognition ? FakeRecognition : undefined;
      Object.defineProperty(window, 'SpeechRecognition', { value: ctor, configurable: true });
      Object.defineProperty(window, 'webkitSpeechRecognition', { value: ctor, configurable: true });
    },
    {
      ms: opts.msPerUtterance ?? 400,
      recognition: opts.recognition ?? true,
      transcript: opts.transcript ?? 'I noticed the cup on the table',
      recognitionMs: opts.recognitionMs ?? 300,
    },
  );
}

export type SpeechLog = { log: { text: string; voice: string | null; rate: number }[]; active: number; maxActive: number };

export function speechLog(page: Page): Promise<SpeechLog> {
  return page.evaluate(() => (window as unknown as { __speech: SpeechLog }).__speech);
}
