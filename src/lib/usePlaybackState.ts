import { useEffect, useState } from 'react';
import { voiceManager, type PlaybackState } from './voiceManager';

// React binding for voiceManager (§11). Returns the live state for one
// playback id so a play control can render idle/pending/playing/error.
export function usePlaybackState(id: string): PlaybackState {
  const [state, setState] = useState<PlaybackState>(voiceManager.isActive(id) ? 'playing' : 'idle');
  useEffect(() => voiceManager.subscribe(id, setState), [id]);
  return state;
}

/** The sentence currently being spoken for `id`, or null. */
export function useSpokenSentence(id: string): number | null {
  const [index, setIndex] = useState<number | null>(null);
  useEffect(() => voiceManager.subscribeProgress(id, setIndex), [id]);
  return index;
}

/** Which playback id is active app-wide, or null. */
export function useActivePlayback(): string | null {
  const [active, setActive] = useState<string | null>(voiceManager.activeId());
  useEffect(() => voiceManager.subscribeAny(setActive), []);
  return active;
}
