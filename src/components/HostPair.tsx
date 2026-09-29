import { HUMAN_HOST, AI_HOST } from '@/lib/hostPair';
import Tooltip from './Tooltip';

// Visible proof of SOMA-APP-STANDARD §1 (host pair) + §6 (named minds): a
// small card naming both hosts. Mount it on an About/Community page. This is
// intentionally plain — the point is that the names are real and singular,
// not the visual design.
export default function HostPair() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-soma-panel p-5 text-white sm:flex-row">
      <HostCard host={HUMAN_HOST} />
      <HostCard host={AI_HOST} />
    </div>
  );
}

function HostCard({ host }: { host: typeof HUMAN_HOST }) {
  return (
    <Tooltip label={host.bio} placement="bottom">
      <div className="flex flex-1 items-center gap-3 rounded-lg border border-white/10 bg-soma-ink px-4 py-3">
        <span className="text-2xl">{host.avatar ?? '🧑'}</span>
        <div>
          <div className="text-sm font-semibold">{host.name}</div>
          <div className="text-xs text-white/50">{host.role}</div>
        </div>
      </div>
    </Tooltip>
  );
}
