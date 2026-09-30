const LAST_LESSON_KEY = 'acim-last-lesson';

export function readLastLessonNumber(): number | null {
  try {
    const raw = localStorage.getItem(LAST_LESSON_KEY);
    if (raw == null) return null;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > 50) return null;
    return n;
  } catch {
    return null;
  }
}

export function writeLastLessonNumber(n: number): void {
  try {
    if (Number.isInteger(n) && n >= 1 && n <= 50) {
      localStorage.setItem(LAST_LESSON_KEY, String(n));
    }
  } catch {
    /* ignore */
  }
}

export function resolveHomeLessonNumber(): number {
  return readLastLessonNumber() ?? 1;
}
