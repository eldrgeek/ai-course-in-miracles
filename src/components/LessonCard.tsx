import { Link } from 'react-router-dom';
import Tooltip from '@/components/Tooltip';
import type { LessonRecord, LessonVoice } from '@/lib/lessonTypes';
import { voiceLabel } from '@/lib/lessonVoice';

const VOICES: LessonVoice[] = ['classic', 'secular', 'buddhist'];

type LessonCardProps = {
  lesson: LessonRecord;
  voice: LessonVoice;
  onVoiceChange: (voice: LessonVoice) => void;
};

function practiceLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^\d+\./.test(l));
}

export default function LessonCard({ lesson, voice, onVoiceChange }: LessonCardProps) {
  const voiceBody = lesson.voices[voice];
  const steps = practiceLines(lesson.practiceSteps);
  const prev = lesson.lesson > 1 ? lesson.lesson - 1 : null;
  const next = lesson.lesson < 50 ? lesson.lesson + 1 : null;

  return (
    <article className="lesson-card" data-testid="lesson-card">
      <header className="lesson-card__head">
        <p className="lesson-card__eyebrow">Lesson {lesson.lesson}</p>
        <h1 className="lesson-card__title">{lesson.title}</h1>
      </header>

      <section className="lesson-card__section" aria-labelledby="lesson-idea-heading">
        <h2 id="lesson-idea-heading" className="lesson-card__label">The idea</h2>
        <p className="lesson-card__body">{lesson.idea}</p>
      </section>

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
        <p className="lesson-card__body" data-testid="lesson-voice-body">{voiceBody}</p>
      </section>

      <section className="lesson-card__section" aria-labelledby="lesson-practice-heading">
        <h2 id="lesson-practice-heading" className="lesson-card__label">Practice</h2>
        <ol className="lesson-card__steps">
          {steps.map((step, i) => (
            <li key={i}>{step.replace(/^\d+\.\s*/, '')}</li>
          ))}
        </ol>
      </section>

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
    </article>
  );
}
