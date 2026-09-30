export function parsePracticeSteps(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\./.test(l))
    .map((l) => l.replace(/^\d+\.\s*/, ''));
}

export function firstSentence(text: string): string {
  const trimmed = text.trim();
  const m = trimmed.match(/^[^.!?]+[.!?]/);
  return m ? m[0].trim() : trimmed;
}

export function lessonRepeatsThroughDay(lesson: {
  short_practice_per_day: number | null;
  sessions_per_day: number | null;
  practice_note: string | null;
}): boolean {
  return (
    lesson.short_practice_per_day != null ||
    lesson.sessions_per_day != null ||
    (lesson.practice_note != null && /through the day|times today|repeat/i.test(lesson.practice_note))
  );
}

export const RUN_STALE_MS = 24 * 60 * 60 * 1000;

export function localDateKey(): string {
  try {
    return new Date().toLocaleDateString('en-CA');
  } catch {
    return '1970-01-01';
  }
}
