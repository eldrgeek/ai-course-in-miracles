import type { LessonVoice } from '@/lib/lessonTypes';

export const LESSON_VOICE_STORAGE_KEY = 'acim-lesson-voice';

export const DEFAULT_LESSON_VOICE: LessonVoice = 'secular';

export function readStoredVoice(): LessonVoice {
  try {
    const raw = localStorage.getItem(LESSON_VOICE_STORAGE_KEY);
    if (raw === 'classic' || raw === 'secular' || raw === 'buddhist') {
      return raw;
    }
  } catch {
    /* private mode or blocked storage */
  }
  return DEFAULT_LESSON_VOICE;
}

export function writeStoredVoice(voice: LessonVoice): void {
  try {
    localStorage.setItem(LESSON_VOICE_STORAGE_KEY, voice);
  } catch {
    /* ignore */
  }
}

export function voiceLabel(voice: LessonVoice): string {
  switch (voice) {
    case 'classic':
      return 'Classic';
    case 'secular':
      return 'Secular';
    case 'buddhist':
      return 'Buddhist';
  }
}
