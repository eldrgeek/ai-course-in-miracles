export type LessonVoice = 'classic' | 'secular' | 'buddhist';

export type LessonRecord = {
  lesson: number;
  title: string;
  theme: string | null;
  canonical_url: string;
  canonical_title_check: string | null;
  short_practice_per_day: number | null;
  practice_length_minutes: number | string | null;
  sessions_per_day: number | null;
  practice_note: string | null;
  idea: string;
  voices: {
    classic: string;
    secular: string;
    buddhist: string;
  };
  practiceSteps: string;
  guideQuestions: string;
  studentResistance: string;
  readOriginal: string;
};

export type LessonsFile = {
  lessons: LessonRecord[];
};
