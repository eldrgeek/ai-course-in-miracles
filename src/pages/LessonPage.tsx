import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import LessonCard from '@/components/LessonCard';
import { getLesson } from '@/lib/lessonsData';
import type { LessonVoice } from '@/lib/lessonTypes';
import { readStoredVoice, writeStoredVoice } from '@/lib/lessonVoice';
import '@/styles/lesson-card.css';

export default function LessonPage() {
  const { n } = useParams<{ n: string }>();
  const lessonNum = Number(n);
  const lesson = Number.isInteger(lessonNum) ? getLesson(lessonNum) : undefined;
  const [voice, setVoice] = useState<LessonVoice>(() => readStoredVoice());

  useEffect(() => {
    setVoice(readStoredVoice());
  }, [lessonNum]);

  if (!lesson) {
    return <Navigate to="/lesson/1" replace />;
  }

  const onVoiceChange = (v: LessonVoice) => {
    setVoice(v);
    writeStoredVoice(v);
  };

  return (
    <main className="lesson-page">
      <LessonCard lesson={lesson} voice={voice} onVoiceChange={onVoiceChange} />
    </main>
  );
}
