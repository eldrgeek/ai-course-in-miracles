// ─────────────────────────────────────────────────────────────────────────────
// The guide's built-in brain: a pure state machine over the 50 simplified
// lessons. It runs with no network and no key, and it is also the fallback
// whenever the model function is missing or slow.
//
// House rules (Mike, 2026-12-04: "guide them, gently, without walls of text"):
//   · every reply is one to three short sentences, with at most one question
//   · the next step is offered as chips, so nobody has to type to go on
//   · a lesson runs inside the chat, one step at a time
//   · nothing promises an outcome (scripts/copy-rules.json)
//
// Written 2026-12-04 by Claude Opus 5.5 for Mike Wolf, thread
// "ACIM: Rebuild as prompt-first guide".
// ─────────────────────────────────────────────────────────────────────────────
import simple from './simpleLessons.json';
import { DEFAULT_HOST, HOSTS, HOST_ANSWERS, type HostId } from './host';

export type SimpleLesson = {
  n: number;
  line: string;
  say: string;
  steps: string[];
  ask: string;
};

export const LESSONS: SimpleLesson[] = (simple as { lessons: SimpleLesson[] }).lessons;
export const LAST_LESSON = LESSONS.length;

export function getSimpleLesson(n: number): SimpleLesson | undefined {
  return LESSONS.find((l) => l.n === n);
}

export function originalUrl(n: number): string {
  return `https://lessons.acim.org/en/chapters/lesson-${n}`;
}

/** A chip is a ready-made reply. `send` is what it says when tapped. */
export type Chip = { label: string; send: string };

export type Mode =
  | { kind: 'chat' }
  | { kind: 'offer'; lesson: number }
  | { kind: 'step'; lesson: number; step: number }
  | { kind: 'reflect'; lesson: number };

export type GuideState = {
  mode: Mode;
  /** Lessons the person has walked through on this device. */
  done: number[];
  /** Last lesson they started; "continue" picks up after it. */
  current: number | null;
  /** Topics already explained, so nothing is said twice. */
  told: string[];
  /** Who the person is talking with. */
  host: HostId;
};

export const INITIAL_STATE: GuideState = { mode: { kind: 'chat' }, done: [], current: null, told: [], host: DEFAULT_HOST };

export type GuideReply = {
  /** Short lines. The UI shows each as its own bubble line. */
  text: string;
  chips: Chip[];
  /** Present when a lesson is on screen, so the UI can show its card. */
  lesson?: { n: number; title: string; say?: string; step?: number; of?: number };
  link?: { href: string; label: string };
  state: GuideState;
};

// ── Chips ────────────────────────────────────────────────────────────────────
const C = {
  yesTry: { label: 'Yes, let’s try', send: 'yes' },
  notNow: { label: 'Not now', send: 'not now' },
  done: { label: 'Done', send: 'done' },
  stuck: { label: 'This feels hard', send: 'this feels hard' },
  skip: { label: 'Skip this one', send: 'skip' },
  next: { label: 'Next lesson', send: 'next lesson' },
  talk: { label: 'Just talk', send: 'just talk' },
  bothering: { label: 'Something’s bothering me', send: 'Something is bothering me' },
  whatIs: { label: 'What is this course?', send: 'What is A Course in Miracles?' },
  start: { label: 'Start at lesson 1', send: 'start at lesson 1' },
  religious: { label: 'Is it religious?', send: 'Is it religious?' },
  who: { label: 'Who am I talking to?', send: 'Who are you?' },
};

function continueChip(state: GuideState): Chip | null {
  const n = nextLessonNumber(state);
  if (state.current === null && state.done.length === 0) return null;
  return { label: `Continue with lesson ${n}`, send: `lesson ${n}` };
}

export function nextLessonNumber(state: GuideState): number {
  if (state.current !== null && !state.done.includes(state.current)) return state.current;
  const top = Math.max(0, ...state.done, state.current ?? 0);
  return Math.min(top + 1, LAST_LESSON);
}

export function openingChips(state: GuideState): Chip[] {
  const cont = continueChip(state);
  return [...(cont ? [cont] : []), ...HOST_ANSWERS];
}

// ── Feelings → lessons ───────────────────────────────────────────────────────
// Ordered: the first match wins. Each line pairs words people use with the
// lesson that speaks to them and a short, plain acknowledgement.
const FEELINGS: { re: RegExp; lesson: number; ack: string }[] = [
  { re: /\b(afraid|fear|scared|frighten|terrified|panic|dread)/, lesson: 48, ack: 'Fear is hard to sit with.' },
  { re: /\b(anxious|anxiety|worr(y|ied|ying)|nervous|uneasy|stress(ed)?)\b/, lesson: 47, ack: 'That sounds like a lot to carry.' },
  { re: /\b(alone|lonely|isolated|abandoned|nobody)\b/, lesson: 41, ack: 'Feeling alone is painful.' },
  { re: /\b(forgive|forgiveness|grudge|resent|resentment|betray(ed)?)\b/, lesson: 46, ack: 'Forgiving can feel impossible at first.' },
  { re: /\b(angry|anger|mad|furious|annoyed|irritated|frustrat(ed|ing)|upset|hurt)\b/, lesson: 5, ack: 'That sounds upsetting.' },
  { re: /\b(unfair|victim|they did|blame|their fault|did this to me)\b/, lesson: 31, ack: 'It’s hard when it feels done to you.' },
  { re: /\b(overwhelm(ed)?|racing|can'?t stop thinking|busy mind|too much)\b/, lesson: 8, ack: 'A crowded mind is tiring.' },
  { re: /\b(regret|past|memories|memory|used to)\b/, lesson: 7, ack: 'The past can be loud.' },
  { re: /\b(decide|decision|choice|choose|don'?t know what to do|what should i do)\b/, lesson: 24, ack: 'Not knowing is uncomfortable.' },
  { re: /\b(guidance|direction|lost|stuck)\b/, lesson: 49, ack: 'Feeling lost is a real place to start from.' },
  { re: /\b(peace|calm|quiet|rest)\b/, lesson: 34, ack: 'Wanting peace is a good place to begin.' },
  { re: /\b(sad|grief|griev|depress|down|low)\b/, lesson: 50, ack: 'I’m sorry it’s heavy right now.' },
  { re: /\b(guilt|guilty|ashamed|shame|bad person)\b/, lesson: 39, ack: 'Guilt weighs a lot.' },
  { re: /\b(weak|tired|exhausted|can'?t cope|not enough)\b/, lesson: 38, ack: 'It sounds like you’re running low.' },
  { re: /\b(meaning|meaningless|pointless|confus(ed|ing))\b/, lesson: 1, ack: 'That’s an honest place to start.' },
];

const CRISIS = /\b(kill myself|suicid|end my life|self[- ]harm|hurt myself|want to die)\b/;

export function matchFeeling(text: string): { lesson: number; ack: string } | null {
  const t = text.toLowerCase();
  for (const f of FEELINGS) if (f.re.test(t)) return { lesson: f.lesson, ack: f.ack };
  return null;
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function lessonHead(l: SimpleLesson, step?: number) {
  return {
    n: l.n,
    title: `Lesson ${l.n}`,
    say: l.say,
    ...(step !== undefined ? { step: step + 1, of: l.steps.length } : {}),
  };
}

function withTold(state: GuideState, topic: string): GuideState {
  return state.told.includes(topic) ? state : { ...state, told: [...state.told, topic] };
}

function offer(state: GuideState, n: number, lead: string): GuideReply {
  const l = getSimpleLesson(n)!;
  return {
    text: `${lead} Lesson ${n} says: ${l.line} Want to try it? It takes a minute or two.`,
    chips: [C.yesTry, { label: 'Tell me more', send: 'tell me more' }, C.notNow],
    lesson: lessonHead(l),
    state: { ...state, mode: { kind: 'offer', lesson: n } },
  };
}

function startLesson(state: GuideState, n: number): GuideReply {
  const l = getSimpleLesson(n)!;
  return {
    text: `${l.line} You’ll use the sentence above. Step 1: ${l.steps[0]}`,
    chips: [C.done, C.stuck, C.skip],
    lesson: lessonHead(l, 0),
    state: { ...state, current: n, mode: { kind: 'step', lesson: n, step: 0 } },
  };
}

function stepReply(state: GuideState, n: number, step: number): GuideReply {
  const l = getSimpleLesson(n)!;
  if (step >= l.steps.length) {
    return {
      text: `That’s the practice. ${l.ask}`,
      chips: [
        { label: 'Nothing much', send: 'nothing much happened' },
        { label: 'I’d rather not say', send: 'I’d rather not say' },
      ],
      lesson: lessonHead(l),
      state: { ...state, mode: { kind: 'reflect', lesson: n } },
    };
  }
  return {
    text: `Step ${step + 1}: ${l.steps[step]}`,
    chips: [C.done, C.stuck],
    lesson: lessonHead(l, step),
    state: { ...state, mode: { kind: 'step', lesson: n, step } },
  };
}

function finishLesson(state: GuideState, n: number, heard: string): GuideReply {
  const done = state.done.includes(n) ? state.done : [...state.done, n].sort((a, b) => a - b);
  const quiet = /\b(nothing|no|not much|rather not)\b/i.test(heard);
  const thanks = quiet
    ? 'That’s fine. Nothing is a real result, and there’s no right answer.'
    : 'Thank you for looking. There’s no right answer here.';
  const next = Math.min(n + 1, LAST_LESSON);
  const chips: Chip[] = [];
  if (n < LAST_LESSON) chips.push({ label: `Lesson ${next}`, send: `lesson ${next}` });
  chips.push({ label: 'Again later today', send: 'remind me how' }, C.talk);
  return {
    text: `${thanks} You can say “${getSimpleLesson(n)!.say}” again any time today.`,
    chips,
    link: { href: originalUrl(n), label: `Read lesson ${n} in the original` },
    state: { ...state, done, current: n, mode: { kind: 'chat' } },
  };
}

// ── The turn ─────────────────────────────────────────────────────────────────
const YES = /^(y|yes|yeah|yep|sure|ok(ay)?|let'?s( go| try| do it)?|go|ready|start|please)\b/i;
const NO = /^(no|nope|not now|later|maybe later|no thanks)\b/i;
const DONE = /^(done|next|ok(ay)?|did it|finished|got it|yes|yep|ready)\b/i;

/** Typed text the built-in engine should answer itself, even when the model is on. */
export function isCommand(state: GuideState, input: string): boolean {
  const t = input.trim().toLowerCase();
  if (state.mode.kind !== 'chat') return true;
  if (CRISIS.test(t)) return true;
  return /\blesson\s*\d{1,3}\b|^\d{1,3}$|\b(continue|next lesson|keep going|where i left off)\b|^start\b|^(hi|hello|hey)\W*$/.test(t);
}

/**
 * One turn. `earlier` is what the person said before, so "suggest a practice"
 * can match a feeling they named a few turns back.
 */
export function respond(prev: GuideState, input: string, earlier = ''): GuideReply {
  const text = input.trim();
  const t = text.toLowerCase();
  const state = prev;
  const mode = state.mode;

  if (CRISIS.test(t)) {
    return {
      text: 'I’m really glad you said it. I’m an AI and can’t keep you safe, but people can, right now. In the US, call or text 988. Elsewhere, findahelpline.com lists free lines.',
      chips: [C.talk],
      link: { href: 'https://findahelpline.com', label: 'Find a helpline' },
      state: { ...state, mode: { kind: 'chat' } },
    };
  }

  // Lesson by number works from anywhere.
  const num = t.match(/\blesson\s*(\d{1,3})\b/) ?? t.match(/^(\d{1,3})$/);
  if (num) {
    const n = Number(num[1]);
    if (n >= 1 && n <= LAST_LESSON) return startLesson(state, n);
    return {
      text: `So far I walk through lessons 1 to ${LAST_LESSON}. Want to start at the beginning?`,
      chips: [C.start, C.talk],
      state: { ...state, mode: { kind: 'chat' } },
    };
  }
  if (/\b(start|begin)\b.*\b(beginning|lesson 1|first)\b|^start at lesson 1$|^from the (start|beginning)$/.test(t)) {
    return startLesson(state, 1);
  }
  if (/\b(continue|next lesson|keep going|pick up|where i left off)\b/.test(t)) {
    return startLesson(state, nextLessonNumber(state));
  }

  // Inside a lesson.
  if (mode.kind === 'offer') {
    if (YES.test(t)) return startLesson(state, mode.lesson);
    if (NO.test(t)) {
      return {
        text: 'That’s fine. We can just talk, or you can pick any lesson whenever you like.',
        chips: [C.bothering, C.whatIs, C.start],
        state: { ...state, mode: { kind: 'chat' } },
      };
    }
    if (/\b(more|explain|what does that mean|why)\b/.test(t)) {
      const l = getSimpleLesson(mode.lesson)!;
      return {
        text: `It’s a practice, not a belief test. You say one sentence, “${l.say}”, and notice what happens. You don’t have to agree with it first.`,
        chips: [C.yesTry, C.notNow],
        lesson: lessonHead(l),
        state,
      };
    }
  }
  if (mode.kind === 'step') {
    if (/\b(skip|stop|quit|exit|leave)\b/.test(t)) {
      return {
        text: 'Of course. We can come back to it whenever you like.',
        chips: [C.talk, { label: 'Next lesson', send: `lesson ${Math.min(mode.lesson + 1, LAST_LESSON)}` }],
        state: { ...state, mode: { kind: 'chat' } },
      };
    }
    if (/\b(hard|difficult|can'?t|stuck|silly|doesn'?t make sense|false|lying|don'?t believe)\b/.test(t)) {
      return {
        text: 'That’s a fair reaction, and it’s fine to say so. You don’t have to believe the sentence. Try it as an experiment, gently, and just notice.',
        chips: [{ label: 'Okay, I’ll try', send: 'done' }, C.skip],
        lesson: lessonHead(getSimpleLesson(mode.lesson)!, mode.step),
        state,
      };
    }
    if (DONE.test(t) || t.length > 0) return stepReply(state, mode.lesson, mode.step + 1);
  }
  if (mode.kind === 'reflect') return finishLesson(state, mode.lesson, text);

  // Conversation.
  if (/^(hi|hello|hey|good (morning|evening|afternoon))\b/.test(t)) {
    return {
      text: `Hello, I’m ${HOSTS[state.host].name}. I’m here to walk through the Workbook with you, one small practice at a time. What brings you here today?`,
      chips: openingChips(state),
      state,
    };
  }
  if (/\bwho (are|is) (you|this)\b|\bare you (an? )?(ai|bot|human|real|person)\b|who am i talking/.test(t)) {
    return {
      text: `I’m ${HOSTS[state.host].name}, an AI and a fellow student, not a teacher. Helen and Bill are named to honor the Course’s scribes, not to replace them. I can walk through a practice with you.`,
      chips: [C.start, C.bothering],
      state: withTold(state, 'who'),
    };
  }
  if (/\bdaily practice\b|\bevery day\b|\ba habit\b/.test(t)) {
    return {
      text: 'Good. A minute or two a day is plenty, and the lessons build gently on each other. Shall we start with lesson 1?',
      chips: [C.start, { label: 'How does it work?', send: 'How does this work?' }],
      state,
    };
  }
  if (/\b(studied|read|done|did) (it|the course|the workbook|acim)\b.*\b(before|already)\b|\bstudied the course\b/.test(t)) {
    return {
      text: 'Welcome back. Would you like to pick a lesson by number, or shall I suggest one?',
      chips: [
        { label: 'Suggest one', send: 'suggest a practice' },
        continueChip(state) ?? C.start,
      ],
      state,
    };
  }
  if (/\bhow does (this|it) work\b|\bhow do i (use|start)\b/.test(t)) {
    return {
      text: 'You tell me what’s going on, or ask anything. When it fits, I offer one short lesson, and we do it together, one step at a time.',
      chips: [C.start, C.bothering],
      state: withTold(state, 'how'),
    };
  }
  if (/\bcurious\b/.test(t)) {
    return respond(state, 'What is A Course in Miracles?');
  }
  if (/\breligio|christian|god|jesus|spiritual\b|believe/.test(t)) {
    return {
      text: 'The Course uses Christian words like God and Holy Spirit. You don’t need to believe anything to try a practice. You can treat each one as an experiment.',
      chips: [C.start, C.who],
      state: withTold(state, 'religious'),
    };
  }
  if (/\bwhat (is|'s) (this|it|a course in miracles|the course|acim)\b|\b(course in miracles|acim|workbook)\b/.test(t)) {
    if (state.told.includes('course')) {
      return {
        text: 'In short: one small daily practice, in plain words. Want to try the first one?',
        chips: [C.start, C.religious],
        state,
      };
    }
    return {
      text: 'A Course in Miracles is a book of spiritual practice. Its Workbook has a short lesson for each day of the year. Here we try the first 50, in simple words, one minute at a time.',
      chips: [C.start, C.religious, C.who],
      state: withTold(state, 'course'),
    };
  }
  if (/\bremind me how\b/.test(t)) {
    const n = state.current ?? 1;
    const l = getSimpleLesson(n)!;
    return {
      text: `Whenever you remember, pause and say: “${l.say}” A few seconds is enough.`,
      chips: [C.next, C.talk],
      state,
    };
  }
  if (/\bjust talk\b/.test(t)) {
    return {
      text: 'Sure. What’s on your mind?',
      chips: [C.bothering, C.whatIs],
      state: { ...state, mode: { kind: 'chat' } },
    };
  }
  if (/\b(something('s| is) bothering me|bothering|bothered|problem|trouble)\b/.test(t) && !matchFeeling(t) && !/practice/.test(t)) {
    return {
      text: 'I’m listening. What happened, in a sentence or two?',
      chips: [],
      state,
    };
  }

  const feeling = matchFeeling(t);
  if (feeling) return offer(state, feeling.lesson, feeling.ack);

  if (/\b(suggest a practice|find one that fits|a practice|try something)\b/.test(t)) {
    const fromBefore = matchFeeling(earlier);
    if (fromBefore) return offer(state, fromBefore.lesson, 'Here’s one that may fit.');
    const n = nextLessonNumber(state);
    return offer(state, n, n === 1 ? 'Let’s start at the beginning.' : 'Here’s where you left off.');
  }

  if (/\b(thank|thanks)\b/.test(t)) {
    return { text: 'You’re welcome. I’m here whenever you want another practice.', chips: openingChips(state), state };
  }

  return {
    text: 'Thank you for telling me. I’m best at small practices. Would one help with this, or would you rather keep talking?',
    chips: [
      { label: 'Suggest a practice', send: 'suggest a practice' },
      continueChip(state) ?? C.start,
      C.talk,
    ],
    state,
  };
}
