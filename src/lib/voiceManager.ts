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
// ─────────────────────────────────────────────────────────────────────────────

export type PlaybackState = 'idle' | 'pending' | 'playing' | 'error';

type Listener = (state: PlaybackState) => void;

class VoiceManager {
  private currentId: string | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private listeners = new Map<string, Set<Listener>>();

  /** Subscribe to state changes for one playback id (e.g. a clip/character id). */
  subscribe(id: string, listener: Listener): () => void {
    if (!this.listeners.has(id)) this.listeners.set(id, new Set());
    this.listeners.get(id)!.add(listener);
    return () => this.listeners.get(id)?.delete(listener);
  }

  private emit(id: string, state: PlaybackState) {
    this.listeners.get(id)?.forEach((fn) => fn(state));
  }

  /** Is `id` the one currently playing (or about to)? */
  isActive(id: string): boolean {
    return this.currentId === id;
  }

  /** Stop whatever is currently playing, browser-wide. Safe to call when idle. */
  stopAll(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
    }
    const prevId = this.currentId;
    this.currentAudio = null;
    this.currentId = null;
    if (prevId) this.emit(prevId, 'idle');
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
