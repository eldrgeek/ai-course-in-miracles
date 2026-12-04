// What the guide remembers on this device: lessons walked through, the last
// lesson started, and whether replies are read aloud. Nothing leaves the device.
import { INITIAL_STATE, type GuideState } from './engine';

const KEY = 'acim.guide.v1';

type Saved = { done: number[]; current: number | null; told: string[]; host: string; speakReplies: boolean };

export function loadSaved(): { state: GuideState; speakReplies: boolean } {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { state: INITIAL_STATE, speakReplies: false };
    const s = JSON.parse(raw) as Partial<Saved>;
    return {
      state: {
        ...INITIAL_STATE,
        done: Array.isArray(s.done) ? s.done.filter((n) => Number.isInteger(n)) : [],
        current: typeof s.current === 'number' ? s.current : null,
        told: Array.isArray(s.told) ? s.told : [],
        host: s.host === 'bill' ? 'bill' : 'helen',
      },
      speakReplies: Boolean(s.speakReplies),
    };
  } catch {
    return { state: INITIAL_STATE, speakReplies: false };
  }
}

export function save(state: GuideState, speakReplies: boolean): void {
  try {
    const s: Saved = { done: state.done, current: state.current, told: state.told, host: state.host, speakReplies };
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: nothing to keep */
  }
}
