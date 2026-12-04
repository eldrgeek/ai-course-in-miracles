// The two AI hosts (Mike, 2026-12-04): "Helen (not Schucman) and Bill (not
// Thetford). They honor the scribes but do not replace them." Helen speaks
// in the Course's own warmer language; Bill says the same things in plain
// words. The person picks who they talk with; the choice is kept on the device.
import type { Chip } from './engine';

export type HostId = 'helen' | 'bill';

export type Host = {
  id: HostId;
  name: string;
  /** The "honor, not replace" line, in Mike's words. */
  not: string;
  style: string;
  /** Hints for picking a device voice for read-aloud. */
  voiceHints: RegExp;
};

export const HOSTS: Record<HostId, Host> = {
  helen: {
    id: 'helen',
    name: 'Helen',
    not: 'not Schucman',
    style: 'the Course’s own words, warmly',
    voiceHints: /samantha|serena|karen|moira|victoria|zira|aria|jenny|female|google uk english female|google us english/i,
  },
  bill: {
    id: 'bill',
    name: 'Bill',
    not: 'not Thetford',
    style: 'plain, everyday words',
    voiceHints: /daniel|alex|fred|tom|david|guy|male|google uk english male|arthur|aaron/i,
  },
};

export const DEFAULT_HOST: HostId = 'helen';

export const HONOR_LINE =
  'Helen (not Schucman) and Bill (not Thetford) honor the scribes of the Course but do not replace them.';

export function hostGreeting(id: HostId): string[] {
  const me = HOSTS[id];
  const other = HOSTS[id === 'helen' ? 'bill' : 'helen'];
  return [
    `I’m ${me.name}, one of the two AI hosts here. ${other.name} is the other.`,
    'I’d like to learn what you’re looking for and help you with the Course.',
    'I have a few questions for you, and I hope you have some for me.',
  ];
}

/** The host's first question, with answers the person can tap. */
export const HOST_QUESTION = 'To start: what brings you here today?';
export const HOST_ANSWERS: Chip[] = [
  { label: 'Something’s bothering me', send: 'Something is bothering me' },
  { label: 'I’m curious about the Course', send: 'I’m curious about the Course' },
  { label: 'I want a daily practice', send: 'I want a daily practice' },
  { label: 'I’ve studied it before', send: 'I’ve studied the Course before' },
];

/** Questions the person might ask the host. */
export const ASK_ME: Chip[] = [
  { label: 'What is A Course in Miracles?', send: 'What is A Course in Miracles?' },
  { label: 'Do I have to be religious?', send: 'Do I have to be religious?' },
  { label: 'How does this work?', send: 'How does this work?' },
  { label: 'Who are Helen and Bill?', send: 'Who are you?' },
];
