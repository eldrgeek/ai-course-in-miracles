import type {
  LearnerProfile,
  LessonRunState,
  LessonScoreRecord,
  PracticeEntryRecord,
} from './types';

/** Supabase-backed store will implement this interface in a later phase. */
export interface LearnerStore {
  getProfile(): LearnerProfile;
  setVoice(voice: LearnerProfile['voice']): void;

  getRun(lessonNumber: number): LessonRunState | null;
  saveRun(state: LessonRunState): void;
  clearRun(lessonNumber: number): void;

  saveNotice(lessonNumber: number, text: string): void;
  getNotice(lessonNumber: number): string | null;

  saveScore(record: LessonScoreRecord): void;
  getScore(lessonNumber: number): LessonScoreRecord | null;

  addPracticeEntry(entry: PracticeEntryRecord): void;
  listPracticeEntries(): PracticeEntryRecord[];
}
