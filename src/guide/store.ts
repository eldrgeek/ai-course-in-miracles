// What the guide remembers on this device: lessons walked through, the last
// lesson started, what the person brought up last, who they chose to talk
// with, how many visits, and which opening questions were used lately (so a
// second visit does not start the same way). Nothing leaves the device.
import { INITIAL_STATE, type GuideState } from './engine';

const KEY = 'acim.guide.v1';

type Saved = {
  done: number[];
  current: number | null;
  told: string[];
  host: string;
  topic: string | null;
  speakReplies: boolean;
  /** True once the person has picked Helen or Bill. */
  chosen: boolean;
  visits: number;
  recent: string[];
};

export type Loaded = { state: GuideState; speakReplies: boolean; chosen: boolean; visits: number; recent: string[] };

function read(): Partial<Saved> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>;
  } catch {
    return {};
  }
}

function write(patch: Partial<Saved>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch }));
  } catch {
    /* private mode: nothing to keep */
  }
}

export function loadSaved(): Loaded {
  const s = read();
  return {
    state: {
      ...INITIAL_STATE,
      done: Array.isArray(s.done) ? s.done.filter((n) => Number.isInteger(n)) : [],
      current: typeof s.current === 'number' ? s.current : null,
      // "Told" is per visit: a new visit may explain again, in other words.
      told: [],
      host: s.host === 'bill' ? 'bill' : 'helen',
      topic: typeof s.topic === 'string' ? s.topic : null,
    },
    speakReplies: Boolean(s.speakReplies),
    chosen: Boolean(s.chosen),
    visits: Number.isInteger(s.visits) ? (s.visits as number) : 0,
    recent: Array.isArray(s.recent) ? s.recent.filter((x) => typeof x === 'string').slice(0, 6) : [],
  };
}

export function save(state: GuideState, speakReplies: boolean): void {
  write({ done: state.done, current: state.current, host: state.host, topic: state.topic, speakReplies });
}

export function saveChosen(host: string): void {
  write({ host, chosen: true });
}

/** Count this visit and remember its opening, once per page load. */
export function recordVisit(openingId: string, before: { visits: number; recent: string[] }): void {
  write({ visits: before.visits + 1, recent: [openingId, ...before.recent].slice(0, 6) });
}
