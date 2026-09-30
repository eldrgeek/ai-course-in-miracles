// ─────────────────────────────────────────────────────────────────────────────
// clarity.ts — the §8 v3 "clarity loop" classifier: decide whether a feedback
// submission is specific enough to file, or needs one clarifying question.
//
// STUB: this is a heuristic (length + presence of a concrete noun/verb),
// NOT an LLM call. The canonical soma-feedback-svc backend
// (SOMA/standards/soma-feedback/) uses a real model; wiring one here needs an
// API key this template doesn't ship with. Swap `classify()` for a call to
// your inference provider of choice when you fork this — the interface
// (text + conversation history in, {status, question?} out) is the only
// contract callers depend on. Documented as a stub in SOMA-STANDARD-CHECKLIST.md.
// ─────────────────────────────────────────────────────────────────────────────

export interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

export type ClarityResult = { status: 'clarify'; question: string } | { status: 'accepted' };

const VAGUE_WORDS = ['broken', 'bad', 'weird', 'issue', 'problem', 'bug', "doesn't work", 'not working'];

export function classify(text: string, conversation: ConversationTurn[]): ClarityResult {
  const trimmed = text.trim();

  // Already asked once this thread — accept on the second turn regardless,
  // so the loop can never trap a reporter indefinitely (matches §8's "collect
  // one reply" contract: exactly one clarify round, not an interrogation).
  const alreadyClarified = conversation.some((t) => t.role === 'assistant');
  if (alreadyClarified) return { status: 'accepted' };

  if (trimmed.length >= 24) return { status: 'accepted' };

  const lower = trimmed.toLowerCase();
  const isVague = VAGUE_WORDS.some((w) => lower.includes(w)) || trimmed.length < 12;
  if (isVague) {
    return {
      status: 'clarify',
      question: 'Thanks — can you say a bit more about what happened, and where you were when it did?',
    };
  }
  return { status: 'accepted' };
}
