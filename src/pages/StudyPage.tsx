import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import LessonCard from '@/components/LessonCard';
import ChatComposer from '@/features/study/ChatComposer';
import ThreadLine from '@/features/study/ThreadLine';
import { useLocalThread } from '@/features/study/useLocalThread';
import { APP_NAME } from '@/lib/appConfig';
import { getLesson } from '@/lib/lessonsData';
import type { LessonVoice } from '@/lib/lessonTypes';
import { readStoredVoice, writeStoredVoice } from '@/lib/lessonVoice';
import { useFeedbackArea } from '@/lib/useFeedbackArea';
import '@/features/study/study-layout.css';
import '@/styles/lesson-card.css';

export default function StudyPage() {
  useFeedbackArea('study');
  const { n } = useParams<{ n?: string }>();
  const lessonNum = n ? Number(n) : 1;
  const lesson = Number.isInteger(lessonNum) ? getLesson(lessonNum) : undefined;
  const [voice, setVoice] = useState<LessonVoice>(() => readStoredVoice());
  const [cardExpanded, setCardExpanded] = useState(false);
  const thread = useLocalThread();

  useEffect(() => {
    setVoice(readStoredVoice());
  }, [lessonNum]);

  if (!lesson) {
    return <Navigate to="/" replace />;
  }

  const onVoiceChange = (v: LessonVoice) => {
    setVoice(v);
    writeStoredVoice(v);
  };

  return (
    <div className="study-root" data-testid="study-screen">
      <div className={`study-shell${cardExpanded ? ' study-shell--card-expanded' : ''}`}>
        <header className="study-top">{APP_NAME}</header>
        <aside
          className={`study-card-pane${cardExpanded ? ' lesson-card-pane--expanded' : ''}`}
          aria-label="Lesson card"
        >
          <main className="lesson-page">
            <LessonCard
              lesson={lesson}
              voice={voice}
              onVoiceChange={onVoiceChange}
              onExpandedChange={setCardExpanded}
            />
          </main>
        </aside>

        <section className="study-chat-pane" aria-label="Study chat">
          <div className="study-thread" aria-live="polite" data-testid="study-thread">
            {thread.messages.map((msg) => (
              <ThreadLine key={msg.id} message={msg} />
            ))}
          </div>
          <ChatComposer
            text={thread.composerText}
            canSend={thread.composerCanSend}
            placeholder="Message your study partner…"
            ariaLabel="Message"
            onTextChange={thread.setComposerText}
            onSend={thread.sendMessage}
            onKeyDown={thread.handleComposerKeyDown}
            registerComposerRef={thread.registerComposerRef}
            autosizeComposer={thread.autosizeComposer}
          />
        </section>
      </div>
    </div>
  );
}
