import { AI_HOST } from '@/lib/hostPair';
import SpokenText from '@/components/voice/SpokenText';
import type { SpokenBlock } from '@/lib/speechText';

type Props = {
  children: string;
  /** When set, the line is rendered as sentences that highlight while read aloud. */
  speech?: { id: string; block: SpokenBlock };
};

export default function RunTandemLine({ children, speech }: Props) {
  return (
    <div className="lesson-run__tandem" data-testid="run-tandem-line">
      <div className="lesson-run__tandem-cue">
        <span className="lesson-run__tandem-name">{AI_HOST.name}</span>
        <span className="lesson-run__tandem-badge">AI</span>
      </div>
      <p className="lesson-run__tandem-text">
        {speech ? <SpokenText id={speech.id} block={speech.block} /> : children}
      </p>
    </div>
  );
}
