/** Fixed Tandem lines for the guided run (no model). Source: LESSON-FLOW §4 and INTRODUCTION-PRINCIPLES §3. */

export type RunLessonInfo = {
  title: string;
  practice_length_minutes: number | string | null;
};

export function tandemArriveLine(lesson: RunLessonInfo): string {
  const minutes =
    lesson.practice_length_minutes != null
      ? String(lesson.practice_length_minutes)
      : 'a short';
  return `Hi, I'm Tandem, an AI study partner. Today's lesson is "${lesson.title}". It asks for about ${minutes} minute${minutes === '1' ? '' : 's'} when you practise. You can pause or leave at any point and pick up where you left off.`;
}

export const TANDEM_PREDICTION_INTRO =
  'Before you start, is there anything you expect or hope will happen? You can write it below or leave it blank. The Introduction asks for the practice, not a forecast.';

export const TANDEM_PREDICTION_SAVED =
  'Thanks, that is honest. I will not promise it happens or does not. The practice is to look and see.';

export const TANDEM_PRACTICE_STRAIN =
  'If strain shows up, the lessons say you can stop. You can use Leave for now and come back later.';

export const TANDEM_NOTICE_PROMPT = 'What did you notice, if anything? "Not much" is a real answer.';

export const TANDEM_NOTHING_HAPPENED =
  'Thank you for saying so. Nothing is a real observation, and it is allowed. The lesson is to do it and see, not to get a particular result.';

export const TANDEM_ROUND_DONE =
  'That round is done. You can do another later today, or move on to what you noticed.';

export const TANDEM_CLOSE =
  'This lesson is done for now. There is no score on how it went — only what you noticed, if you chose to write it.';

export const RUN_LINE_STRINGS: string[] = [
  TANDEM_PREDICTION_INTRO,
  TANDEM_PREDICTION_SAVED,
  TANDEM_PRACTICE_STRAIN,
  TANDEM_NOTICE_PROMPT,
  TANDEM_NOTHING_HAPPENED,
  TANDEM_ROUND_DONE,
  TANDEM_CLOSE,
];
