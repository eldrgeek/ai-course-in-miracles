import { useEffect, useState } from 'react';
import { voiceManager, type PlaybackState } from './voiceManager';

// React binding for voiceManager (§11). Returns the live state for one
// playback id so a play control can render idle/pending/playing/error.
export function usePlaybackState(id: string): PlaybackState {
  const [state, setState] = useState<PlaybackState>(voiceManager.isActive(id) ? 'playing' : 'idle');
  useEffect(() => voiceManager.subscribe(id, setState), [id]);
  return state;
}
