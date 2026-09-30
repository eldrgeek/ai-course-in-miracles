import { AI_HOST } from '@/lib/hostPair';

export default function RunTandemLine({ children }: { children: string }) {
  return (
    <div className="lesson-run__tandem" data-testid="run-tandem-line">
      <div className="lesson-run__tandem-cue">
        <span className="lesson-run__tandem-name">{AI_HOST.name}</span>
        <span className="lesson-run__tandem-badge">AI</span>
      </div>
      <p className="lesson-run__tandem-text">{children}</p>
    </div>
  );
}
