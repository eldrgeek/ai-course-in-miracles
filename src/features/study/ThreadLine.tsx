import { AI_HOST } from '@/lib/hostPair';
import type { StudyThreadMessage } from './types';

export default function ThreadLine({ message }: { message: StudyThreadMessage }) {
  if (message.role === 'user') {
    return (
      <div className="chat-line chat-line--visitor chat-line--minimal" data-testid="thread-user">
        <p>{message.text}</p>
      </div>
    );
  }

  return (
    <div className="chat-line chat-line--guide chat-line--minimal" data-testid="thread-guide">
      <div className="chat-cue chat-cue--study">
        <span className="chat-cue-label">{AI_HOST.name}</span>
        <span className="chat-ai-label">AI</span>
      </div>
      <p>{message.text}</p>
    </div>
  );
}
