import { Link } from 'react-router-dom';
import AiPartners from '@/features/agents/AiPartners';

export default function AgentsPage() {
  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-4 text-sm">
        <Link to="/" className="text-white/60 underline">
          ← back
        </Link>
      </div>
      <h1 className="mb-1 text-xl font-semibold text-white">AI partners</h1>
      <p className="mb-6 text-sm text-white/50">SOMA-APP-STANDARD §14 / §14a</p>
      <AiPartners />
    </div>
  );
}
