// Splits text into sentences for read-aloud. Each sentence is spoken as its own
// utterance, so the caption can highlight it and Stop takes effect between
// short pieces (Chrome also cuts off long utterances).

const ABBREVIATIONS = /\b(?:e\.g|i\.e|etc|Mr|Mrs|Ms|Dr|St|vs|No)\.$/i;

export function splitSentences(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const out: string[] = [];
  // A sentence ends at . ! ? (optionally followed by closing quotes/brackets) and a space.
  const re = /[.!?]+["'”’)\]]*\s+/g;
  let start = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean))) {
    const end = m.index + m[0].length;
    const piece = clean.slice(start, end).trim();
    if (ABBREVIATIONS.test(piece)) continue;
    out.push(piece);
    start = end;
  }
  const rest = clean.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/** One block of text in a spoken script, with the index of its first sentence. */
export type SpokenBlock = { key: string; sentences: string[]; offset: number };

/** Flattens blocks of text into one sentence list, keeping each block's offset. */
export function buildScript(blocks: { key: string; text: string }[]): {
  sentences: string[];
  blocks: SpokenBlock[];
} {
  const sentences: string[] = [];
  const out: SpokenBlock[] = [];
  for (const b of blocks) {
    const s = splitSentences(b.text);
    out.push({ key: b.key, sentences: s, offset: sentences.length });
    sentences.push(...s);
  }
  return { sentences, blocks: out };
}
