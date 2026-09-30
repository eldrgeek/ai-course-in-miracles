/** Pre-practice lines from docs/expectation-audit-2026-09-30.md */
export const PRE_PRACTICE_BY_VOICE = {
  classic:
    'Before you begin, put down any picture of what this practice should do for you. Do it as it is given, and look at what happens, whatever it is. If nothing happens, that is also what happened.',
  secular:
    'Before you start, check whether you have already decided what this should do for you. If you have, set that guess to one side. Run the practice as written, then write down what you actually saw.',
  buddhist:
    'Before you sit, let any forecast of the result go, as you would let go any other thought. Do the practice, and watch what comes up, including nothing.',
} as const;

export type PrePracticeVoice = keyof typeof PRE_PRACTICE_BY_VOICE;

export function prePracticeLine(voice: PrePracticeVoice): string {
  return PRE_PRACTICE_BY_VOICE[voice];
}
