import { useSpokenSentence } from '@/lib/usePlaybackState';
import type { SpokenBlock } from '@/lib/speechText';

/** Renders a block as sentences and highlights the one being read aloud. Captions are always on. */
export default function SpokenText({ id, block }: { id: string; block: SpokenBlock }) {
  const current = useSpokenSentence(id);
  const last = block.sentences.length - 1;
  return (
    <>
      {block.sentences.map((sentence, i) => {
        const on = current === block.offset + i;
        return (
          <span
            key={i}
            className={`spoken-sentence${on ? ' spoken-sentence--current' : ''}`}
            data-spoken-current={on ? 'true' : undefined}
          >
            {sentence}
            {i < last ? ' ' : ''}
          </span>
        );
      })}
    </>
  );
}
