// The two AI hosts (Mike, 2026-12-04): "Helen (not Schucman) and Bill (not
// Thetford). They honor the scribes but do not replace them." Helen speaks
// in the Course's own warmer language; Bill says the same things in plain
// words.
//
// Mike, 2026-12-05: the page must make clear they are not Helen and Bill;
// the person is asked who they would like to talk with, knowing they can
// change later; and the host leads with a question that is not rote: "A
// person going there twice should not have the same conversation." So the
// opening question comes from a pool, never repeats the last few visits, and
// on a return visit picks up what the person did or said last time.
import type { Chip } from './engine';

export type HostId = 'helen' | 'bill';

export type Host = {
  id: HostId;
  name: string;
  /** The person each host is not. */
  notWho: string;
  /** One line for the chooser. */
  style: string;
  /** Hints for picking a device voice for read-aloud. */
  voiceHints: RegExp;
};

export const HOSTS: Record<HostId, Host> = {
  helen: {
    id: 'helen',
    name: 'Helen',
    notWho: 'Helen Schucman',
    style: 'Speaks in the Course’s own language, warmly.',
    voiceHints: /samantha|serena|karen|moira|victoria|zira|aria|jenny|female|google uk english female|google us english/i,
  },
  bill: {
    id: 'bill',
    name: 'Bill',
    notWho: 'Bill Thetford',
    style: 'Says the same things in plain, everyday words.',
    voiceHints: /daniel|alex|fred|tom|david|guy|male|google uk english male|arthur|aaron/i,
  },
};

export const DEFAULT_HOST: HostId = 'helen';
export const otherHost = (id: HostId): HostId => (id === 'helen' ? 'bill' : 'helen');

/** Said plainly wherever the hosts appear. */
export const NOT_THEM_LINE =
  'Helen and Bill are AIs. They are not Helen Schucman and Bill Thetford, who wrote down A Course in Miracles. The names honor the scribes; they do not replace them.';

// ── Opening questions ────────────────────────────────────────────────────────

/** What the host remembers from earlier visits on this device. */
export type Memory = {
  visits: number;
  /** Ids of the openings used on recent visits, newest first. */
  recent: string[];
  /** The last lesson started, if any. */
  lesson: number | null;
  /** A short name for what the person brought up last time ("anger"). */
  topic: string | null;
};

export type Opening = { id: string; lines: string[]; question: string; chips: Chip[] };

type Candidate = { id: string; question: string; chips: Chip[]; fits?: (m: Memory) => boolean; weight?: number };

const c = (label: string, send = label): Chip => ({ label, send });

const FIRST: Candidate[] = [
  {
    id: 'brings',
    question: 'What brings you here today?',
    chips: [c('Something’s bothering me', 'Something is bothering me'), c('I’m curious about the Course'), c('I want a daily practice'), c('I’ve studied it before', 'I’ve studied the Course before')],
  },
  {
    id: 'know',
    question: 'What do you know about A Course in Miracles so far?',
    chips: [c('Nothing yet', 'I don’t know anything about it yet'), c('I’ve heard of it'), c('I’ve read some of it'), c('I’ve studied it for years')],
  },
  {
    id: 'hope',
    question: 'What would you like to get from a few minutes here?',
    chips: [c('Some peace', 'I’d like some peace'), c('To understand the Course', 'I want to understand the Course'), c('A daily practice', 'I want a daily practice'), c('Not sure yet', 'I’m not sure yet')],
  },
  {
    id: 'met',
    question: 'Is the Course new to you, or have you met it before?',
    chips: [c('It’s new to me'), c('I’ve dipped into it', 'I’ve dipped into it a little'), c('I know it well')],
  },
  {
    id: 'mind',
    question: 'What’s on your mind today?',
    chips: [c('Something’s bothering me', 'Something is bothering me'), c('Just curious', 'I’m just curious'), c('I’d like some quiet')],
  },
  {
    id: 'heard',
    question: 'How did you come across the Course?',
    chips: [c('A friend told me', 'A friend told me about it'), c('I read about it'), c('I’ve had the book for years', 'I’ve had the book for years'), c('I just found this page')],
  },
];

const AGAIN: Candidate[] = [
  {
    id: 'lesson-stay',
    question: '',
    chips: [],
    fits: (m) => m.lesson !== null,
    weight: 3,
  },
  {
    id: 'topic-now',
    question: '',
    chips: [],
    fits: (m) => m.topic !== null,
    weight: 3,
  },
  {
    id: 'since',
    question: 'What’s been on your mind since last time?',
    chips: [c('Something’s bothering me', 'Something is bothering me'), c('Nothing much', 'Nothing much, really'), c('A question about the Course', 'I have a question about the Course')],
  },
  {
    id: 'arriving',
    question: 'How are you arriving today?',
    chips: [c('Calm'), c('Busy', 'Busy and a bit scattered'), c('Heavy', 'Heavy'), c('Curious')],
  },
  {
    id: 'today',
    question: 'What would you like to do with our time today?',
    chips: [c('Try a lesson', 'I’d like to try a lesson'), c('Just talk', 'just talk'), c('Ask about the Course', 'I have a question about the Course')],
  },
  {
    id: 'noticed',
    question: 'Have you noticed anything in your days since we last talked?',
    chips: [c('A little', 'I noticed a little'), c('Not really'), c('I forgot all about it', 'Honestly I forgot all about it')],
  },
];

function fill(id: string, m: Memory): { question: string; chips: Chip[] } {
  if (id === 'lesson-stay' && m.lesson !== null) {
    const next = Math.min(m.lesson + 1, 50);
    return {
      question: `Last time we tried lesson ${m.lesson}. Did anything from it stay with you?`,
      chips: [c('A little', `A little of lesson ${m.lesson} stayed with me`), c('Not really', `Not much stayed from lesson ${m.lesson}`), ...(next > m.lesson ? [c(`Go on to lesson ${next}`, `lesson ${next}`)] : [])],
    };
  }
  if (id === 'topic-now' && m.topic) {
    return {
      question: `Last time you mentioned ${m.topic}. How is that now?`,
      chips: [c('A bit better', `It’s a bit better than it was`), c('About the same', `It’s about the same`), c('Something else today', 'Something else is on my mind today')],
    };
  }
  return { question: '', chips: [] };
}

function weightedPick<T extends { weight?: number }>(items: T[], rand: () => number): T {
  const total = items.reduce((s, i) => s + (i.weight ?? 1), 0);
  let r = rand() * total;
  for (const i of items) {
    r -= i.weight ?? 1;
    if (r <= 0) return i;
  }
  return items[items.length - 1];
}

const HELLO_AGAIN = [
  (me: string) => `Welcome back. It’s ${me}.`,
  (me: string) => `Hello again, ${me} here.`,
  (me: string) => `Good to see you again. It’s ${me}.`,
];

/**
 * The host's greeting and first question for this visit. Never the opening
 * used on the last three visits; on a return visit it leans toward what the
 * person did or said last time.
 */
export function pickOpening(host: HostId, m: Memory, rand: () => number = Math.random): Opening {
  const me = HOSTS[host].name;
  const other = HOSTS[otherHost(host)].name;
  const first = m.visits === 0;
  const pool = (first ? FIRST : [...AGAIN, ...FIRST]).filter((o) => (o.fits ? o.fits(m) : true));
  const fresh = pool.filter((o) => !m.recent.slice(0, 3).includes(o.id));
  const chosen = weightedPick(fresh.length ? fresh : pool, rand);
  const filled = chosen.question ? { question: chosen.question, chips: chosen.chips } : fill(chosen.id, m);
  const lines = first
    ? [
        `I’m ${me}, an AI host here. ${other} is the other, and you can switch to ${other} any time.`,
        'I’m here to learn what you’re looking for and to help you with the Course. I have some questions for you, and I hope you have some for me.',
      ]
    : [HELLO_AGAIN[Math.floor(rand() * HELLO_AGAIN.length)](me)];
  return { id: chosen.id, lines, question: filled.question, chips: filled.chips };
}

export const openingText = (o: Opening) => `${o.lines.join(' ')} ${o.question}`;

/** Questions the person might ask the host. */
export const ASK_ME: Chip[] = [
  { label: 'What is A Course in Miracles?', send: 'What is A Course in Miracles?' },
  { label: 'Do I have to be religious?', send: 'Do I have to be religious?' },
  { label: 'How does this work?', send: 'How does this work?' },
  { label: 'Are you the real Helen and Bill?', send: 'Are you the real Helen and Bill?' },
];

/** The first-visit answers, used by the built-in guide's tests. */
export const HOST_ANSWERS: Chip[] = FIRST[0].chips;
