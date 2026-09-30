import lessonsJson from '@/generated/lessons.json';
import type { LessonRecord, LessonsFile } from '@/lib/lessonTypes';

const data = lessonsJson as LessonsFile;

export function getAllLessons(): LessonRecord[] {
  return data.lessons;
}

export function getLesson(n: number): LessonRecord | undefined {
  return data.lessons.find((l) => l.lesson === n);
}
