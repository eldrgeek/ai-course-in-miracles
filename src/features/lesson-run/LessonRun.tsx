import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PracticeEntryForm from '@/components/PracticeEntryForm';
import RunTandemLine from '@/components/RunTandemLine';
import DictationButton from '@/components/voice/DictationButton';
import ReadAloudButton from '@/components/voice/ReadAloudButton';
import SpokenText from '@/components/voice/SpokenText';
import VoiceSettingsButton from '@/components/voice/VoiceSettings';
import { prePracticeLine } from '@/content/prePractice';
import {
  TANDEM_CLOSE,
  TANDEM_NOTICE_PROMPT,
  TANDEM_PRACTICE_STRAIN,
  TANDEM_PREDICTION_INTRO,
  TANDEM_ROUND_DONE,
  tandemArriveLine,
} from '@/content/runLines';
import type { LessonRunState, RunPhase } from '@/data/types';
import { useLearnerStore } from '@/data/useLearnerStore';
import { useAuth } from '@/features/auth/AuthProvider';
import type { LessonRecord, LessonVoice } from '@/lib/lessonTypes';
import {
  firstSentence,
  lessonRepeatsThroughDay,
  localDateKey,
  parsePracticeSteps,
  RUN_STALE_MS,
} from '@/lib/practiceSteps';
import { speakWithPrefs } from '@/lib/speak';
import { readSpeechPrefs } from '@/lib/speechPrefs';
import { buildScript, type SpokenBlock } from '@/lib/speechText';
import { voiceManager } from '@/lib/voiceManager';
import './lesson-run.css';

const SCORE_PROMPT =
  'How useful has this been to you so far? Only you can say. A low number is information.';

function signInHref(path: string, prompt: string): string {
  const next = encodeURIComponent(path);
  const p = encodeURIComponent(prompt);
  return `/sign-in?next=${next}&prompt=${p}`;
}

function appendDictated(prev: string, text: string): string {
  const base = prev.replace(/\s+$/, '');
  return base ? `${base} ${text}` : text;
}

/** The visible text of one run screen, in reading order, keyed by where it is shown. */
function screenText(
  run: LessonRunState,
  lesson: LessonRecord,
  steps: string[],
  voice: LessonVoice,
): { key: string; text: string }[] {
  switch (run.phase) {
    case 'arrive':
      return [
        { key: 'title', text: lesson.title },
        { key: 'lede', text: firstSentence(lesson.idea) },
        { key: 'tandem', text: tandemArriveLine(lesson) },
      ];
    case 'prediction':
      return [
        { key: 'tandem', text: TANDEM_PREDICTION_INTRO },
        { key: 'pre', text: prePracticeLine(voice) },
      ];
    case 'practice':
      return [
        { key: 'step', text: steps[run.stepIndex] ?? '' },
        { key: 'tandem', text: TANDEM_PRACTICE_STRAIN },
      ];
    case 'round-offer':
      return [{ key: 'tandem', text: TANDEM_ROUND_DONE }];
    case 'notice':
      return [{ key: 'tandem', text: TANDEM_NOTICE_PROMPT }];
    case 'optional':
      return [{ key: 'score', text: SCORE_PROMPT }];
    case 'close':
      return [{ key: 'tandem', text: TANDEM_CLOSE }];
  }
  return [];
}

function freshRun(lessonNumber: number): LessonRunState {
  return {
    lessonNumber,
    phase: 'arrive',
    stepIndex: 0,
    roundsToday: 0,
    timerOn: false,
    timerElapsedSec: 0,
    updatedAt: new Date().toISOString(),
  };
}

function normalizeRun(saved: LessonRunState, stepsLen: number): LessonRunState {
  const age = Date.now() - new Date(saved.updatedAt).getTime();
  let stepIndex = saved.stepIndex;
  if (saved.phase === 'practice' && age > RUN_STALE_MS) {
    stepIndex = 0;
  }
  if (stepIndex < 0) stepIndex = 0;
  if (stepIndex >= stepsLen && stepsLen > 0) stepIndex = stepsLen - 1;
  return { ...saved, stepIndex };
}

type Props = {
  lesson: LessonRecord;
  voice: LessonVoice;
};

export default function LessonRun({ lesson, voice }: Props) {
  const store = useLearnerStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const steps = parsePracticeSteps(lesson.practiceSteps);
  const repeats = lessonRepeatsThroughDay(lesson);
  const runPath = `/lesson/${lesson.lesson}/run`;
  const stepHeadingId = useId();

  const [run, setRun] = useState<LessonRunState>(() => {
    const existing = store.getRun(lesson.lesson);
    if (existing && existing.phase !== 'close') {
      let s = normalizeRun(existing, steps.length);
      if (s.phase === 'arrive' && (s.stepIndex > 0 || s.introDoneDate)) {
        s = { ...s, phase: s.introDoneDate ? 'practice' : 'prediction' };
      }
      return s;
    }
    return freshRun(lesson.lesson);
  });
  const [predictionDraft, setPredictionDraft] = useState(run.predictionNote ?? '');
  const [noticeDraft, setNoticeDraft] = useState(run.noticeText ?? '');
  const [scoreValue, setScoreValue] = useState<number | null>(null);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [practiceSaved, setPracticeSaved] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [timerTick, setTimerTick] = useState(run.timerElapsedSec);
  const stepRef = useRef<HTMLHeadingElement>(null);
  const runRef = useRef(run);
  runRef.current = run;
  // Read-aloud only follows a press by the student, so nothing speaks on page load.
  const studentActedRef = useRef(false);

  const speechId = `lesson-run:${lesson.lesson}:${run.phase}:${run.stepIndex}:${voice}`;
  const script = buildScript(screenText(run, lesson, steps, voice));
  const blockFor = (key: string): SpokenBlock | undefined => script.blocks.find((b) => b.key === key);
  const spoken = (key: string) => {
    const block = blockFor(key);
    return block ? { id: speechId, block } : undefined;
  };
  const scriptRef = useRef(script.sentences);
  scriptRef.current = script.sentences;

  const persist = useCallback(
    (next: LessonRunState) => {
      const stamped = { ...next, updatedAt: new Date().toISOString() };
      setRun(stamped);
      store.saveRun(stamped);
    },
    [store],
  );

  useEffect(() => {
    stepRef.current?.focus();
  }, [run.phase, run.stepIndex]);

  // A new screen stops the old one's reading; with read-aloud on, it reads the new one.
  useEffect(() => {
    if (voiceManager.activeId()?.startsWith('lesson-run:')) voiceManager.stopAll();
    if (studentActedRef.current && readSpeechPrefs().readAloud) {
      void speakWithPrefs(speechId, scriptRef.current);
    }
  }, [speechId]);

  useEffect(
    () => () => {
      if (voiceManager.activeId()?.startsWith('lesson-run:')) voiceManager.stopAll();
    },
    [],
  );

  useEffect(() => {
    if (!run.timerOn) return;
    const id = window.setInterval(() => {
      setTimerTick((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [run.timerOn]);

  useEffect(() => {
    if (!run.timerOn) return;
    const id = window.setInterval(() => {
      const current = runRef.current;
      persist({ ...current, timerElapsedSec: timerTick });
    }, 5000);
    return () => window.clearInterval(id);
  }, [run.timerOn, timerTick, persist]);

  const goPhase = (phase: RunPhase, patch: Partial<LessonRunState> = {}) => {
    persist({ ...run, ...patch, phase });
  };

  const today = localDateKey();

  const onBegin = () => {
    if (run.introDoneDate === today) {
      goPhase('practice', { stepIndex: run.stepIndex, arriveDoneDate: today });
      return;
    }
    goPhase('prediction', { arriveDoneDate: today });
  };

  const onReady = () => {
    const note = predictionDraft.trim();
    goPhase('practice', {
      stepIndex: 0,
      predictionNote: note || undefined,
      introDoneDate: today,
    });
  };

  const advanceStep = () => {
    if (run.stepIndex + 1 < steps.length) {
      persist({ ...run, stepIndex: run.stepIndex + 1, phase: 'practice' });
      return;
    }
    if (repeats) {
      const rounds = run.roundsToday + 1;
      persist({
        ...run,
        roundsToday: rounds,
        phase: 'round-offer',
      });
    } else {
      goPhase('notice');
    }
  };

  const backStep = () => {
    if (run.stepIndex > 0) {
      persist({ ...run, stepIndex: run.stepIndex - 1 });
    }
  };

  const onLeaveConfirm = () => {
    const stamped = { ...runRef.current, updatedAt: new Date().toISOString() };
    store.saveRun(stamped);
    setLeaveOpen(false);
    navigate(`/lesson/${lesson.lesson}`);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setLeaveOpen(true);
        return;
      }
      const target = e.target as HTMLElement;
      if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') return;
      // A focused button or link answers Enter itself; advancing too would act twice.
      if (target.tagName === 'BUTTON' || target.tagName === 'A') return;

      if (e.key === 'Enter' || e.key === ' ') {
        const active = document.activeElement as HTMLElement | null;
        if (run.phase === 'arrive' && active?.dataset?.testid === 'run-begin') {
          e.preventDefault();
          onBegin();
        } else if (run.phase === 'prediction' && e.key === 'Enter') {
          e.preventDefault();
          onReady();
        } else if (run.phase === 'practice' && e.key === 'Enter') {
          e.preventDefault();
          advanceStep();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const progressText =
    run.phase === 'practice' && steps.length > 0
      ? `Step ${run.stepIndex + 1} of ${steps.length}`
      : '';

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const nextLesson = lesson.lesson < 50 ? lesson.lesson + 1 : null;

  return (
    <div
      className="lesson-run"
      data-testid="lesson-run"
      onClickCapture={() => {
        studentActedRef.current = true;
      }}
      onKeyDownCapture={(e) => {
        if (e.key === 'Enter' || e.key === ' ') studentActedRef.current = true;
      }}
    >
      <div className="lesson-run__progress" aria-hidden={!progressText}>
        {progressText ? (
          <span className="lesson-run__progress-text" data-testid="run-step-counter">
            {progressText}
          </span>
        ) : null}
      </div>

      <div aria-live="polite" className="lesson-run__live" data-testid="run-live-region">
        {progressText}
      </div>

      <div className="voice-row" data-testid="run-voice-controls">
        <ReadAloudButton id={speechId} sentences={script.sentences} testId="run-read-aloud" />
        <VoiceSettingsButton testId="run-voice-settings" />
      </div>

      {run.phase === 'arrive' ? (
        <section className="lesson-run__screen" data-testid="run-screen-arrive">
          <p className="lesson-run__eyebrow">Lesson {lesson.lesson}</p>
          <h1 className="lesson-run__title">
            <SpokenText id={speechId} block={blockFor('title')!} />
          </h1>
          <p className="lesson-run__lede">
            <SpokenText id={speechId} block={blockFor('lede')!} />
          </p>
          <RunTandemLine speech={spoken('tandem')}>{tandemArriveLine(lesson)}</RunTandemLine>
          <div className="lesson-run__actions">
            <button
              type="button"
              className="lesson-run__btn lesson-run__btn--primary"
              data-testid="run-begin"
              onClick={onBegin}
            >
              Begin
            </button>
            <Link
              to={`/lesson/${lesson.lesson}`}
              className="lesson-run__btn lesson-run__btn--secondary"
              data-testid="run-read-first"
            >
              Read the lesson first
            </Link>
          </div>
        </section>
      ) : null}

      {run.phase === 'prediction' ? (
        <section className="lesson-run__screen" data-testid="run-screen-prediction">
          <h2 className="lesson-run__screen-title">Set down any prediction</h2>
          <RunTandemLine speech={spoken('tandem')}>{TANDEM_PREDICTION_INTRO}</RunTandemLine>
          <p className="lesson-run__pre-practice" data-testid="run-pre-practice-line">
            <SpokenText id={speechId} block={blockFor('pre')!} />
          </p>
          <label className="lesson-run__field">
            <span className="lesson-run__field-label">
              If you notice a hope or a prediction, you can write it here and leave it aside
            </span>
            <textarea
              value={predictionDraft}
              onChange={(e) => setPredictionDraft(e.target.value)}
              rows={3}
              data-testid="run-prediction-input"
            />
          </label>
          <div className="lesson-run__dictate">
            <DictationButton
              testId="run-prediction-dictate"
              onText={(t) => setPredictionDraft((prev) => appendDictated(prev, t))}
            />
          </div>
          <button
            type="button"
            className="lesson-run__btn lesson-run__btn--primary"
            data-testid="run-ready"
            onClick={onReady}
          >
            Ready
          </button>
        </section>
      ) : null}

      {run.phase === 'practice' ? (
        <section className="lesson-run__screen" data-testid="run-screen-practice">
          <h2
            id={stepHeadingId}
            ref={stepRef}
            tabIndex={-1}
            className="lesson-run__step-title"
            data-voice-hook="step-read"
          >
            <SpokenText id={speechId} block={blockFor('step')!} />
          </h2>
          <RunTandemLine speech={spoken('tandem')}>{TANDEM_PRACTICE_STRAIN}</RunTandemLine>
          <div className="lesson-run__timer-row">
            <button
              type="button"
              className="lesson-run__btn lesson-run__btn--ghost"
              data-testid="run-timer-toggle"
              onClick={() => {
                const on = !run.timerOn;
                persist({ ...run, timerOn: on });
                if (!on) setTimerTick(run.timerElapsedSec);
              }}
            >
              {run.timerOn ? 'Hide timer' : 'Show timer'}
            </button>
            {run.timerOn ? (
              <span className="lesson-run__timer" data-testid="run-timer-display" aria-live="off">
                {formatTimer(timerTick)}
              </span>
            ) : null}
          </div>
          <div className="lesson-run__step-actions">
            <button
              type="button"
              className="lesson-run__btn lesson-run__btn--primary"
              data-testid="run-step-next"
              onClick={advanceStep}
            >
              {run.stepIndex + 1 >= steps.length ? 'Done' : 'Done, next'}
            </button>
            {run.stepIndex > 0 ? (
              <button
                type="button"
                className="lesson-run__link-btn"
                data-testid="run-step-back"
                onClick={backStep}
              >
                Back
              </button>
            ) : null}
            <button
              type="button"
              className="lesson-run__link-btn"
              data-testid="run-leave"
              onClick={() => setLeaveOpen(true)}
            >
              Leave for now
            </button>
          </div>
        </section>
      ) : null}

      {run.phase === 'round-offer' ? (
        <section className="lesson-run__screen" data-testid="run-screen-round">
          <h2 className="lesson-run__screen-title">Another round</h2>
          <RunTandemLine speech={spoken('tandem')}>{TANDEM_ROUND_DONE}</RunTandemLine>
          <p className="lesson-run__lede" data-testid="run-rounds-count">
            {run.roundsToday} round{run.roundsToday === 1 ? '' : 's'} today
          </p>
          <div className="lesson-run__actions">
            <button
              type="button"
              className="lesson-run__btn lesson-run__btn--primary"
              data-testid="run-another-round"
              onClick={() => goPhase('practice', { stepIndex: 0 })}
            >
              Do another round now
            </button>
            <button
              type="button"
              className="lesson-run__btn lesson-run__btn--secondary"
              data-testid="run-round-later"
              onClick={() => goPhase('notice')}
            >
              Do another round later
            </button>
          </div>
        </section>
      ) : null}

      {run.phase === 'notice' ? (
        <section className="lesson-run__screen" data-testid="run-screen-notice">
          <h2 className="lesson-run__screen-title">What did you notice?</h2>
          <RunTandemLine speech={spoken('tandem')}>{TANDEM_NOTICE_PROMPT}</RunTandemLine>
          <label className="lesson-run__field">
            <span className="lesson-run__field-label">What did you notice?</span>
            <textarea
              value={noticeDraft}
              onChange={(e) => setNoticeDraft(e.target.value)}
              rows={4}
              data-voice-hook="notice-input"
              data-testid="run-notice-input"
            />
          </label>
          <div className="lesson-run__dictate">
            <DictationButton
              testId="run-notice-dictate"
              onText={(t) => setNoticeDraft((prev) => appendDictated(prev, t))}
            />
          </div>
          <div className="lesson-run__actions">
            <button
              type="button"
              className="lesson-run__btn lesson-run__btn--primary"
              data-testid="run-notice-continue"
              onClick={() => {
                const text = noticeDraft.trim();
                if (text) {
                  store.saveNotice(lesson.lesson, text);
                  persist({ ...run, noticeText: text });
                }
                goPhase('optional');
              }}
            >
              Continue
            </button>
            <button
              type="button"
              className="lesson-run__link-btn"
              data-testid="run-notice-skip"
              onClick={() => goPhase('optional')}
            >
              Skip
            </button>
          </div>
        </section>
      ) : null}

      {run.phase === 'optional' ? (
        <section className="lesson-run__screen" data-testid="run-screen-optional">
          <h2 className="lesson-run__screen-title">Optional</h2>
          <div className="lesson-run__optional-block" data-testid="run-score-block">
            <p className="lesson-run__score-prompt">
              <SpokenText id={speechId} block={blockFor('score')!} />
            </p>
            {user ? (
              <>
                <div className="lesson-run__score-row" role="group" aria-label="Usefulness score">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`lesson-run__score-btn${scoreValue === n ? ' lesson-run__score-btn--on' : ''}`}
                      data-testid={`run-score-${n}`}
                      onClick={() => setScoreValue(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="lesson-run__btn lesson-run__btn--secondary"
                  data-testid="run-score-save"
                  disabled={scoreValue == null}
                  onClick={() => {
                    if (scoreValue == null) return;
                    store.saveScore({
                      lessonNumber: lesson.lesson,
                      score: scoreValue,
                      updatedAt: new Date().toISOString(),
                    });
                    setScoreSaved(true);
                  }}
                >
                  Save score
                </button>
                {scoreSaved ? (
                  <p className="lesson-run__saved" data-testid="run-score-saved">Saved</p>
                ) : null}
              </>
            ) : (
              <Link
                to={signInHref(runPath, 'Sign in to score this lesson.')}
                className="lesson-run__btn lesson-run__btn--secondary"
                data-testid="run-score-signin"
              >
                Score this lesson
              </Link>
            )}
          </div>

          <div className="lesson-run__optional-block" data-testid="run-used-block">
            <p className="lesson-run__lede">I used this</p>
            {user ? (
              <PracticeEntryForm
                lessonNumber={lesson.lesson}
                savedMessage={practiceSaved ? 'Saved' : undefined}
                onSave={(draft) => {
                  store.addPracticeEntry({
                    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
                    lessonNumber: lesson.lesson,
                    whatHappened: draft.whatHappened,
                    situationTag: draft.situationTag || undefined,
                    noticedText: draft.noticedText || undefined,
                    noticeTags: draft.noticeTags.length ? draft.noticeTags : undefined,
                    createdAt: new Date().toISOString(),
                  });
                  setPracticeSaved(true);
                }}
              />
            ) : (
              <Link
                to={signInHref(runPath, 'Sign in to record that you used this.')}
                className="lesson-run__btn lesson-run__btn--secondary"
                data-testid="run-used-signin"
              >
                I used this
              </Link>
            )}
          </div>

          <button
            type="button"
            className="lesson-run__btn lesson-run__btn--primary"
            data-testid="run-finish"
            onClick={() => {
              goPhase('close');
              store.clearRun(lesson.lesson);
            }}
          >
            Continue to close
          </button>
        </section>
      ) : null}

      {run.phase === 'close' ? (
        <section className="lesson-run__screen" data-testid="run-screen-close">
          <RunTandemLine speech={spoken('tandem')}>{TANDEM_CLOSE}</RunTandemLine>
          <p className="lesson-run__lede">This lesson is done for now.</p>
          <div className="lesson-run__actions">
            {nextLesson ? (
              <Link
                to={`/lesson/${nextLesson}`}
                className="lesson-run__btn lesson-run__btn--primary"
                data-testid="run-next-lesson"
              >
                Lesson {nextLesson}
              </Link>
            ) : null}
            <Link
              to={`/lesson/${lesson.lesson}`}
              className="lesson-run__btn lesson-run__btn--secondary"
              data-testid="run-back-to-lesson"
            >
              Back to the lesson
            </Link>
          </div>
        </section>
      ) : null}

      {leaveOpen ? (
        <div className="lesson-run__dialog-backdrop" role="presentation">
          <div
            className="lesson-run__dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-title"
            data-testid="run-leave-dialog"
          >
            <h2 id="leave-title">Leave for now?</h2>
            <p>Your place in this run is saved on this device.</p>
            <div className="lesson-run__actions">
              <button
                type="button"
                className="lesson-run__btn lesson-run__btn--primary"
                data-testid="run-leave-stay"
                onClick={() => setLeaveOpen(false)}
              >
                Keep going
              </button>
              <button
                type="button"
                className="lesson-run__btn lesson-run__btn--secondary"
                data-testid="run-leave-confirm"
                onClick={onLeaveConfirm}
              >
                Leave for now
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
