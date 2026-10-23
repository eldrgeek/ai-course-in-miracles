import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { parsePracticeSteps } from '@/lib/practiceSteps';
import Tooltip from '@/components/Tooltip';
import LessonAccountGates from '@/components/LessonAccountGates';
import type { LessonRecord, LessonVoice } from '@/lib/lessonTypes';
import { voiceLabel } from '@/lib/lessonVoice';
import { buildScript } from '@/lib/speechText';
import ReadAloudButton from '@/components/voice/ReadAloudButton';
import SpokenText from '@/components/voice/SpokenText';
import VoiceSettingsButton from '@/components/voice/VoiceSettings';

const VOICES: LessonVoice[] = ['classic', 'secular', 'buddhist'];

const LESSON_EXPANDED_KEY = 'acim-lesson-card-expanded';

function readExpandedSession(): boolean {
  try {
    return sessionStorage.getItem(LESSON_EXPANDED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeExpandedSession(expanded: boolean): void {
  try {
    sessionStorage.setItem(LESSON_EXPANDED_KEY, expanded ? '1' : '0');
  } catch {
    /* ignore */
  }
}

type LessonCardProps = {
  lesson: LessonRecord;
  voice: LessonVoice;
  onVoiceChange: (voice: LessonVoice) => void;
  onExpandedChange?: (expanded: boolean) => void;
};

export default function LessonCard({
  lesson,
  voice,
  onVoiceChange,
  onExpandedChange,
}: LessonCardProps) {
  const voiceBody = lesson.voices[voice];
  const steps = parsePracticeSteps(lesson.practiceSteps);
  const stepTexts = steps.map((step) => step.replace(/^\d+\.\s*/, ''));
  // Speech reads the teaching voice the student chose; the speaker is a separate choice.
  const speechId = `lesson-card:${lesson.lesson}:${voice}`;
  const script = buildScript([
    { key: 'title', text: lesson.title },
    { key: 'idea', text: lesson.idea },
    { key: 'voice', text: voiceBody },
    ...stepTexts.map((text, i) => ({ key: `step-${i}`, text })),
  ]);
  const [titleBlock, ideaBlock, voiceBlock, ...stepBlocks] = script.blocks;
  const prev = lesson.lesson > 1 ? lesson.lesson - 1 : null;
  const next = lesson.lesson < 50 ? lesson.lesson + 1 : null;

  const [narrow, setNarrow] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 860px)').matches : false,
  );
  const [expanded, setExpanded] = useState(() => readExpandedSession());

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 860px)');
    const onChange = () => setNarrow(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    onExpandedChange?.(narrow && expanded);
  }, [narrow, expanded, onExpandedChange]);

  const collapsed = narrow && !expanded;

  const toggleExpanded = () => {
    setExpanded((prevState) => {
      const nextState = !prevState;
      writeExpandedSession(nextState);
      return nextState;
    });
  };

  const listen = (
    <ReadAloudButton
      id={speechId}
      sentences={script.sentences}
      testId="lesson-read-aloud"
      onStart={() => {
        if (collapsed) toggleExpanded();
      }}
    />
  );

  return (
    <article
      className={`lesson-card${collapsed ? ' lesson-card--collapsed' : ''}`}
      data-testid="lesson-card"
    >
      <header className="lesson-card__head">
        <p className="lesson-card__eyebrow">Lesson {lesson.lesson}</p>
        <h1 className="lesson-card__title">
          <SpokenText id={speechId} block={titleBlock} />
        </h1>
        {collapsed ? null : (
          <div className="voice-row" data-testid="lesson-voice-controls">
            {listen}
            <VoiceSettingsButton />
          </div>
        )}
      </header>

      <section
        className="lesson-card__section lesson-card__section--idea"
        aria-labelledby="lesson-idea-heading"
      >
        <h2 id="lesson-idea-heading" className="lesson-card__label">The idea</h2>
        <p className="lesson-card__body" data-testid="lesson-idea">
          <SpokenText id={speechId} block={ideaBlock} />
        </p>
      </section>

      <div className="lesson-card__run-cta">
        <Link
          to={`/lesson/${lesson.lesson}/run`}
          className="lesson-card__run-btn"
          data-testid="lesson-do-run"
        >
          Do this lesson
        </Link>
      </div>

      {narrow ? (
        <div className="lesson-card__disclosure-row">
          <button
            type="button"
            className="lesson-card__disclosure"
            aria-expanded={expanded}
            aria-controls="lesson-card-expandable"
            data-testid="lesson-disclosure"
            onClick={toggleExpanded}
          >
            {expanded ? 'Hide the lesson' : 'Show the lesson'}
          </button>
          {/* On a collapsed phone card, Listen shares this row; reading opens the card. */}
          {collapsed ? listen : null}
        </div>
      ) : null}

      <div
        id="lesson-card-expandable"
        className="lesson-card__expandable"
        hidden={collapsed ? true : undefined}
      >
        <section className="lesson-card__section" aria-labelledby="lesson-voice-heading">
          <div className="lesson-card__voice-row">
            <h2 id="lesson-voice-heading" className="lesson-card__label">Voice</h2>
            <Tooltip
              label="Classic keeps Christian-flavoured words. Secular uses plain psychology. Buddhist uses mindfulness language. You can switch any time."
              placement="bottom"
            >
              <div className="lesson-card__voice-switch" role="group" aria-label="Lesson voice">
                {VOICES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`lesson-card__voice-btn${voice === v ? ' lesson-card__voice-btn--active' : ''}`}
                    aria-pressed={voice === v}
                    onClick={() => onVoiceChange(v)}
                    data-testid={`voice-${v}`}
                  >
                    {voiceLabel(v)}
                  </button>
                ))}
              </div>
            </Tooltip>
          </div>
          <p className="lesson-card__body" data-testid="lesson-voice-body">
            <SpokenText id={speechId} block={voiceBlock} />
          </p>
        </section>

        <section className="lesson-card__section" aria-labelledby="lesson-practice-heading">
          <h2 id="lesson-practice-heading" className="lesson-card__label">Practice</h2>
          <ol className="lesson-card__steps" data-testid="lesson-practice-steps">
            {stepBlocks.map((block, i) => (
              <li key={i}>
                <SpokenText id={speechId} block={block} />
              </li>
            ))}
          </ol>
        </section>

        <LessonAccountGates />

        <nav className="lesson-card__nav" aria-label="Lesson navigation">
          {prev ? (
            <Link to={`/lesson/${prev}`} className="lesson-card__nav-btn">
              ← Lesson {prev}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/lesson/${next}`} className="lesson-card__nav-btn">
              Lesson {next} →
            </Link>
          ) : (
            <span />
          )}
        </nav>

        <p className="lesson-card__original">
          <a
            href={lesson.canonical_url}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="read-original-link"
          >
            Read the original
          </a>
        </p>

        <p className="lesson-card__source">
          Our summary of Lesson {lesson.lesson}. The Course belongs to the Foundation for Inner Peace.
        </p>
      </div>
    </article>
  );
}
