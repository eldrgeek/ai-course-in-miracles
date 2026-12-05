// ─────────────────────────────────────────────────────────────────────────────
// The front door: prompt-first, the way PlayMaker's and Jared's are (Mike,
// 2026-12-04: "it should have the prompt-first face that we have in @JF and
// @PM"). The mark, one sentence, one box, a few chips. Once the person speaks,
// the conversation sits on the box and grows upward, and lessons run inside it.
//
// Rules carried over from PlayMaker's front door:
//   · the thread is anchored to the composer and grows upward
//   · the guide speaks in a bubble, and the AI label travels with it
//   · nothing is asked twice
//   · an idle nudge, once, after 15 seconds untouched
//
// Written 2026-12-04 by Claude Opus 5.5 for Mike Wolf, thread
// "ACIM: Rebuild as prompt-first guide".
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { type Chip } from '@/guide/engine';
import { ASK_ME, HOSTS, NOT_THEM_LINE, type HostId } from '@/guide/host';
import { IDLE_MS, useGuide, type Turn } from '@/guide/useGuide';
import { useFeedbackArea } from '@/lib/useFeedbackArea';
import '@/guide/guide.css';

const HINTS = [
  'Answer, or ask anything…',
  'Ask me what the Course is about…',
  'Tell me what’s bothering you…',
  'Say “lesson 1” to begin…',
];

function Mark({ size = 56 }: { size?: number }) {
  return (
    <svg className="g-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id="gm" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#fff4d6" />
          <stop offset="55%" stopColor="#f0c878" />
          <stop offset="100%" stopColor="#f0c878" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#gm)" opacity="0.55" />
      <circle cx="32" cy="32" r="11" fill="#fff4d6" />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" />
    </svg>
  );
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4Z" />
      {on ? (
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
        />
      ) : (
        <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="m16 9 5 6m0-6-5 6" />
      )}
    </svg>
  );
}

function Chips({ chips, onPick, disabled }: { chips: Chip[]; onPick: (c: Chip) => void; disabled?: boolean }) {
  if (!chips.length) return null;
  return (
    <div className="g-chips" role="group" aria-label="Suggestions">
      {chips.map((c) => (
        <button key={c.label} type="button" className="g-chip" disabled={disabled} onClick={() => onPick(c)}>
          {c.label}
        </button>
      ))}
    </div>
  );
}

function HostPicker({ host, onPick, compact }: { host: HostId; onPick: (h: HostId) => void; compact?: boolean }) {
  return (
    <div className={`g-hosts${compact ? ' g-hosts--compact' : ''}`} role="radiogroup" aria-label="Who you talk with">
      {(Object.keys(HOSTS) as HostId[]).map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={host === id}
          className={`g-host${host === id ? ' is-on' : ''}`}
          onClick={() => onPick(id)}
          title={`${HOSTS[id].name}, an AI (not ${HOSTS[id].notWho}). ${HOSTS[id].style}`}
        >
          <span className={`g-avatar g-avatar--${id}`} aria-hidden="true">
            {HOSTS[id].name[0]}
          </span>
          <span className="g-host-name">{HOSTS[id].name}</span>
          {!compact && <span className="g-host-style">{HOSTS[id].style}</span>}
        </button>
      ))}
    </div>
  );
}

function HostChooser({ onPick }: { onPick: (h: HostId) => void }) {
  return (
    <div className="g-choose" role="group" aria-label="Choose who to talk with">
      {(Object.keys(HOSTS) as HostId[]).map((id) => (
        <button key={id} type="button" className="g-choice" onClick={() => onPick(id)}>
          <span className={`g-avatar g-avatar--${id}`} aria-hidden="true">
            {HOSTS[id].name[0]}
          </span>
          <span className="g-choice-name">Talk with {HOSTS[id].name}</span>
          <span className="g-choice-style">{HOSTS[id].style}</span>
          <span className="g-choice-not">An AI, not {HOSTS[id].notWho}</span>
        </button>
      ))}
    </div>
  );
}

function GuideTurn({ turn, showLabel }: { turn: Turn; showLabel: boolean }) {
  const l = turn.lesson;
  return (
    <div className="g-turn g-turn--guide">
      {showLabel && <div className="g-who">{HOSTS[turn.host ?? 'helen'].name} · AI</div>}
      <div className="g-bubble">
        {l && (
          <div className="g-lesson">
            <span className="g-lesson-tag">
              {l.title}
              {l.step ? ` · step ${l.step} of ${l.of}` : ''}
            </span>
            {l.say && <span className="g-lesson-say">“{l.say}”</span>}
          </div>
        )}
        <p>{turn.text}</p>
        {turn.link && (
          <a className="g-link" href={turn.link.href} target="_blank" rel="noreferrer">
            {turn.link.label} ↗
          </a>
        )}
      </div>
    </div>
  );
}

export default function GuidePage() {
  useFeedbackArea('guide');
  const g = useGuide();
  const [hint, setHint] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const threadEnd = useRef<HTMLDivElement>(null);
  const started = g.turns.length > 0;
  const lastGuide = [...g.turns].reverse().find((t) => t.role === 'guide');
  const liveChips = lastGuide?.chips ?? [];

  // Rotating hint, only while the box is empty and nothing has been said.
  useEffect(() => {
    if (started || g.draft) return;
    const id = setInterval(() => setHint((h) => (h + 1) % HINTS.length), 3800);
    return () => clearInterval(id);
  }, [started, g.draft]);

  // Idle nudge, once.
  const { postIdle } = g;
  useEffect(() => {
    if (started) return;
    const q = new URLSearchParams(location.search).get('idle');
    const ms = q ? Number(q) * 1000 || IDLE_MS : IDLE_MS;
    const id = setTimeout(postIdle, ms);
    const cancel = () => clearTimeout(id);
    window.addEventListener('keydown', cancel, { once: true });
    window.addEventListener('pointerdown', cancel, { once: true });
    return () => {
      cancel();
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('pointerdown', cancel);
    };
  }, [started, postIdle]);

  useEffect(() => {
    threadEnd.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [g.turns.length, g.thinking]);

  // Autosize the box up to six lines.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [g.draft]);

  const submit = () => {
    void g.send(g.draft);
    inputRef.current?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };
  const pick = (c: Chip) => void g.send(c.send, { fromChip: true });

  const composer = (
    <form
      className="g-composer"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <label htmlFor="g-input" className="sr-only">
        Ask the guide
      </label>
      <textarea
        id="g-input"
        ref={inputRef}
        rows={1}
        value={g.draft}
        placeholder={g.dictating ? 'Listening…' : started ? 'Reply, or ask anything…' : HINTS[hint]}
        onChange={(e) => g.setDraft(e.target.value)}
        onKeyDown={onKey}
        autoFocus
      />
      <div className="g-actions">
        {g.canListen && (
          <button
            type="button"
            className={`g-icon${g.dictating ? ' is-on' : ''}`}
            aria-pressed={g.dictating}
            aria-label={g.dictating ? 'Stop dictation' : 'Dictate'}
            title={g.dictating ? 'Stop dictation' : 'Speak instead of typing'}
            onClick={g.toggleDictation}
          >
            <MicIcon />
          </button>
        )}
        {g.draft.trim() ? (
          <button type="submit" className="g-send" aria-label="Send">
            <SendIcon />
          </button>
        ) : g.canListen && g.canSpeak ? (
          <button type="button" className="g-talk" onClick={g.startTalk} title="A spoken conversation, hands free">
            Talk
          </button>
        ) : (
          <button type="submit" className="g-send" aria-label="Send" disabled>
            <SendIcon />
          </button>
        )}
      </div>
    </form>
  );

  return (
    <div className={`g-root${started ? ' is-started' : ''}`}>
      <header className="g-top">
        <button type="button" className="g-home" onClick={g.reset} aria-label="Start over">
          <Mark size={28} />
          <span>AI Course in MirAIcles</span>
        </button>
        <nav className="g-nav">
          {started && <HostPicker host={g.state.host} onPick={g.setHost} compact />}
          <Link to="/study">Lessons</Link>
          <Link to="/about">About</Link>
          {g.canSpeak && (
            <button
              type="button"
              className={`g-icon${g.speakReplies ? ' is-on' : ''}`}
              aria-pressed={g.speakReplies}
              aria-label={g.speakReplies ? 'Stop reading replies aloud' : 'Read replies aloud'}
              title={g.speakReplies ? 'Replies are read aloud' : 'Read replies aloud'}
              onClick={g.toggleSpeakReplies}
            >
              <SpeakerIcon on={g.speakReplies} />
            </button>
          )}
        </nav>
      </header>

      {!g.chosen || !g.opening ? (
        <main className="g-door">
          <h1 className="sr-only">AI Course in MirAIcles</h1>
          <Mark />
          <h2 className="g-choose-q">Who would you like to talk with?</h2>
          <HostChooser onPick={g.choose} />
          <p className="g-not">{NOT_THEM_LINE} You can switch from one to the other any time.</p>
        </main>
      ) : !started ? (
        <main className="g-door">
          <h1 className="sr-only">AI Course in MirAIcles</h1>
          <div className="g-door-hosts">
            <HostPicker host={g.state.host} onPick={g.setHost} compact />
            <span className="g-switch-hint">You can switch any time</span>
          </div>
          <div className="g-turn g-turn--guide g-hello">
            <div className="g-who">
              {HOSTS[g.state.host].name} · AI host, not {HOSTS[g.state.host].notWho}
            </div>
            <div className="g-bubble">
              {g.opening.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p className="g-q">{g.opening.question}</p>
            </div>
          </div>
          <Chips chips={g.opening.chips} onPick={pick} />
          {composer}
          <div className="g-askme">
            <span>Or ask me</span>
            <Chips chips={ASK_ME} onPick={pick} />
          </div>
          <p className="g-foot">
            {NOT_THEM_LINE} Both are fellow students, not teachers. Workbook lessons 1–50 in plain words, each linked
            to the original.
          </p>
        </main>
      ) : (
        <>
          <main className="g-thread" aria-live="polite">
            <div className="g-thread-inner">
              {g.turns.map((t, i) =>
                t.role === 'user' ? (
                  <div key={t.id} className="g-turn g-turn--user">
                    <div className="g-bubble">
                      <p>{t.text}</p>
                    </div>
                  </div>
                ) : (
                  <GuideTurn key={t.id} turn={t} showLabel={i === 0 || g.turns[i - 1].role !== 'guide'} />
                ),
              )}
              {g.thinking && (
                <div className="g-turn g-turn--guide">
                  <div className="g-bubble g-dots" aria-label="The guide is thinking">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              )}
              <div ref={threadEnd} />
            </div>
          </main>
          <footer className="g-dock">
            {g.talkMode && (
              <div className={`g-voice g-voice--${g.voice}`} role="status">
                <span className="g-voice-dot" />
                <span>
                  {g.voice === 'listening'
                    ? 'Listening…'
                    : g.voice === 'thinking'
                      ? 'Thinking…'
                      : g.voice === 'speaking'
                        ? 'Speaking…'
                        : 'Talk mode'}
                </span>
                <button type="button" onClick={g.endTalk}>
                  End
                </button>
              </div>
            )}
            {!g.thinking && <Chips chips={liveChips} onPick={pick} />}
            {composer}
          </footer>
        </>
      )}
    </div>
  );
}
