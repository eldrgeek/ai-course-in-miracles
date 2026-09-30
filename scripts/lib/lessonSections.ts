/** Section headings as they appear in content/lessons/*.md */
export const LESSON_SECTION_HEADINGS = [
  'The idea, in our words',
  'Classic voice',
  'Secular voice',
  'Buddhist voice',
  'Practice, step by step',
  'Questions the guide can ask',
  'Where students resist',
  'Read the original',
] as const;

export type LessonSectionHeading = (typeof LESSON_SECTION_HEADINGS)[number];

export const VOICE_SECTION_HEADINGS = ['Classic voice', 'Secular voice', 'Buddhist voice'] as const;

export function canonicalUrlForLesson(n: number): string {
  return `https://lessons.acim.org/en/chapters/lesson-${n}`;
}
