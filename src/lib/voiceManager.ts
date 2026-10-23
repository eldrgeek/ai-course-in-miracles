// ─────────────────────────────────────────────────────────────────────────────
// voiceManager — the shared "one voice at a time, browser-wide" primitive for
// SOMA-APP-STANDARD §11. Filed-not-built in Playmaker (§11's "Filed, not
// built" note calls for exactly this: "a shared voice-manager module — a
// single source of truth for 'what's playing now,' referenced by every play
// control"). This is the first build of it.
//
// Contract:
//   - At most one Audio/playback handle is active at a time, app-wide.
//   - Starting a new playback stops whatever was previously playing first.
//   - Every play control gets real state transitions (idle -> pending ->
//     playing -> idle/error) driven by actual playback events, not a
//     fire-and-forget click handler.
//
// Usage (a play button component):
//   const state = usePlaybackState(clipId);              // 'idle'|'pending'|'playing'|'error'
//   <button onClick={() => voiceManager.play(clipId, () => fetchAudioUrl(id))}>
//
// The manager is deliberately unopinionated about HOW audio is produced (a
// static URL, a TTS proxy call, a pre-cached blob) — callers pass an async
// `resolveUrl()` that resolves to a playable URL; the manager handles the
// exclusivity + state machine around it.
//
// Browser speech (VOICE-DESIGN §1 Tier A) goes through the same registry via
// `speak()`: a list of sentences spoken one utterance at a time, with the
// current sentence index published so captions can highlight it.
// ─────────────────────────────────────────────────────────────────────────────

export type PlaybackState = 'idle' | 'pending' | 'playing' | 'error';

type Listener = (state: PlaybackState) => void;
type ProgressListener = (sentenceIndex: number | null) => void;

export type SpeakOptions = {
  voice?: SpeechSynthesisVoice | null;
  rate?: number;
};

class VoiceManager {
  private currentId: string | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private speaking = false;
  /** True while a microphone is open; nothing speaks then, so the app cannot hear itself. */
  private listening = false;
  /** Bumped on every stop/start so callbacks from a cancelled utterance are ignored. */
  private token = 0;
  private listeners = new Map<string, Set<Listener>>();
  private progressListeners = new Map<string, Set<ProgressListener>>();
  private anyListeners = new Set<(activeId: string | null) => void>();

  /** Subscribe to state changes for one playback id (e.g. a clip/character id). */
  subscribe(id: string, listener: Listener): () => void {
    if (!this.listeners.has(id)) this.listeners.set(id, new Set());
    this.listeners.get(id)!.add(listener);
    return () => this.listeners.get(id)?.delete(listener);
  }

  /** Subscribe to the sentence being spoken for `id` (null when not speaking). */
  subscribeProgress(id: string, listener: ProgressListener): () => void {
    if (!this.progressListeners.has(id)) this.progressListeners.set(id, new Set());
    this.progressListeners.get(id)!.add(listener);
    return () => this.progressListeners.get(id)?.delete(listener);
  }

  /** Subscribe to which id is active, app-wide (null when nothing is). */
  subscribeAny(listener: (activeId: string | null) => void): () => void {
    this.anyListeners.add(listener);
    return () => this.anyListeners.delete(listener);
  }

  /** Opening the microphone stops any speech and blocks new speech until it closes. */
  setListening(on: boolean): void {
    this.listening = on;
    if (on) this.stopAll();
  }

  isListening(): boolean {
    return this.listening;
  }

  activeId(): string | null {
    return this.currentId;
  }

  private emit(id: string, state: PlaybackState) {
    this.listeners.get(id)?.forEach((fn) => fn(state));
    this.anyListeners.forEach((fn) => fn(this.currentId));
  }

  private emitProgress(id: string, index: number | null) {
    this.progressListeners.get(id)?.forEach((fn) => fn(index));
  }

  /** Is `id` the one currently playing (or about to)? */
  isActive(id: string): boolean {
    return this.currentId === id;
  }

  /** Stop whatever is currently playing, browser-wide. Safe to call when idle. */
  stopAll(): void {
    this.token += 1;
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
    }
    if (this.speaking && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.speaking = false;
    const prevId = this.currentId;
    this.currentAudio = null;
    this.currentId = null;
    if (prevId) {
      this.emitProgress(prevId, null);
      this.emit(prevId, 'idle');
    }
  }

  /**
   * Speak `sentences` with the browser's speech synthesis. Stops any other
   * playback first; re-calling with the active id stops it. Resolves when the
   * last sentence ends or playback is stopped. Pass a function as `opts` to
   * read the speaker and rate again before each sentence, so a change made
   * mid-reading applies from the next sentence.
   */
  speak(id: string, sentences: string[], opts: SpeakOptions | (() => SpeakOptions) = {}): Promise<void> {
    if (this.currentId === id) {
      this.stopAll();
      return Promise.resolve();
    }
    this.stopAll();
    if (this.listening) return Promise.resolve();
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || sentences.length === 0) {
      this.emit(id, sentences.length === 0 ? 'idle' : 'error');
      return Promise.resolve();
    }
    const synth = window.speechSynthesis;
    const token = this.token;
    this.currentId = id;
    this.speaking = true;
    this.emit(id, 'pending');

    return new Promise<void>((resolve) => {
      const finish = (state: PlaybackState) => {
        if (token !== this.token) return resolve();
        this.speaking = false;
        this.currentId = null;
        this.emitProgress(id, null);
        this.emit(id, state);
        resolve();
      };
      const sayAt = (i: number) => {
        if (token !== this.token) return resolve();
        if (i >= sentences.length) return finish('idle');
        const o = typeof opts === 'function' ? opts() : opts;
        const u = new SpeechSynthesisUtterance(sentences[i]);
        if (o.voice) {
          u.voice = o.voice;
          u.lang = o.voice.lang;
        }
        if (o.rate) u.rate = o.rate;
        u.onstart = () => {
          if (token !== this.token) return;
          this.emitProgress(id, i);
          if (i === 0) this.emit(id, 'playing');
        };
        u.onend = () => sayAt(i + 1);
        u.onerror = (e) => {
          // 'interrupted' and 'canceled' come from our own stopAll().
          const err = (e as SpeechSynthesisErrorEvent).error;
          if (err === 'interrupted' || err === 'canceled') return resolve();
          finish('error');
        };
        synth.speak(u);
      };
      // Some engines stay paused after a previous cancel(); resume is harmless otherwise.
      synth.resume();
      sayAt(0);
    });
  }

  /**
   * Play `id`. Stops any other active playback first. `resolveUrl` is called
   * AFTER the "pending" state is emitted (so the UI shows a spinner/pulse
   * immediately on click, before network/TTS latency resolves).
   */
  async play(id: string, resolveUrl: () => Promise<string>): Promise<void> {
    // Re-clicking the currently playing control stops it (toggle-to-stop).
    if (this.currentId === id) {
      this.stopAll();
      return;
    }
    this.stopAll();
    this.currentId = id;
    this.emit(id, 'pending');

    let url: string;
    try {
      url = await resolveUrl();
    } catch {
      if (this.currentId === id) {
        this.currentId = null;
        this.emit(id, 'error');
      }
      return;
    }

    // Another play() may have started while we awaited resolveUrl(); bail if so.
    if (this.currentId !== id) return;

    const audio = new Audio(url);
    this.currentAudio = audio;
    audio.addEventListener('playing', () => this.emit(id, 'playing'));
    audio.addEventListener('ended', () => {
      if (this.currentId === id) {
        this.currentId = null;
        this.currentAudio = null;
      }
      this.emit(id, 'idle');
    });
    audio.addEventListener('error', () => {
      if (this.currentId === id) {
        this.currentId = null;
        this.currentAudio = null;
      }
      this.emit(id, 'error');
    });

    try {
      await audio.play();
    } catch {
      if (this.currentId === id) {
        this.currentId = null;
        this.currentAudio = null;
      }
      this.emit(id, 'error');
    }
  }
}

/** Single, module-level instance — the "browser-wide" registry §11 requires. */
export const voiceManager = new VoiceManager();
