import { Link } from 'react-router-dom';
import FeedbackQueue from '@/features/admin/FeedbackQueue';

export default function AdminPage() {
  return (
    <div>
      <div className="border-b border-white/10 bg-soma-panel px-6 py-3 text-sm">
        <Link to="/" className="text-white/60 underline">
          ← back
        </Link>
      </div>
      <FeedbackQueue />
    </div>
  );
}
