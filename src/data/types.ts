import type { LessonVoice } from '@/lib/lessonTypes';

/** Local learner data — Supabase adapter will replace LocalStore persistence. */

export type RunPhase =
  | 'arrive'
  | 'prediction'
  | 'practice'
  | 'round-offer'
  | 'notice'
  | 'optional'
  | 'close';

export type LessonRunState = {
  lessonNumber: number;
  phase: RunPhase;
  stepIndex: number;
  predictionNote?: string;
  noticeText?: string;
  roundsToday: number;
  arriveDoneDate?: string;
  introDoneDate?: string;
  timerOn: boolean;
  timerElapsedSec: number;
  updatedAt: string;
};

export type LessonScoreRecord = {
  lessonNumber: number;
  score: number;
  note?: string;
  updatedAt: string;
};

export type PracticeNoticeTag =
  | 'calmer'
  | 'more-stirred'
  | 'no-change'
  | 'something-else'
  | 'cant-tell';

export type PracticeEntryRecord = {
  id: string;
  lessonNumber: number;
  whatHappened: string;
  situationTag?: string;
  noticedText?: string;
  noticeTags?: PracticeNoticeTag[];
  createdAt: string;
};

export type LearnerProfile = {
  voice: LessonVoice;
};
