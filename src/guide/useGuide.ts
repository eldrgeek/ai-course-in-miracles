// The conversation: built-in engine, model function, device memory and voice,
// behind one hook the page renders. Talk mode loops listen → answer → speak →
// listen, like a phone call, until the person ends it.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getSimpleLesson,
  isCommand,
  matchFeeling,
  respond,
  type Chip,
  type GuideReply,
  type GuideState,
} from './engine';
import { askRemote } from './remote';
import { canListen, canSpeak, listen, speak, stopSpeaking, type ListenHandle } from './speech';
import { loadSaved, recordVisit, save, saveChosen } from './store';
import { HOSTS, openingText, pickOpening, type HostId, type Opening } from './host';

// One visit is counted once per page load, whatever React does twice.
let visitRecorded = false;

export type Turn = {
  id: string;
  role: 'user' | 'guide';
  text: string;
  /** Which host said it (guide turns). */
  host?: HostId;
  chips?: Chip[];
  lesson?: GuideReply['lesson'];
  link?: GuideReply['link'];
};

export type VoiceStatus = 'off' | 'listening' | 'thinking' | 'speaking';

let seq = 0;
const nextId = () => `t${++seq}`;

export const IDLE_MS = 15_000;

export function useGuide() {
  const saved = useRef(loadSaved());
  const [state, setState] = useState<GuideState>(saved.current.state);
  const [chosen, setChosen] = useState(saved.current.chosen);
  const pick = (host: HostId, avoid?: string) =>
    pickOpening(host, {
      visits: saved.current.visits,
      recent: avoid ? [avoid, ...saved.current.recent] : saved.current.recent,
      lesson: saved.current.state.current,
      topic: saved.current.state.topic,
    });
  const [opening, setOpening] = useState<Opening | null>(() => (saved.current.chosen ? pick(saved.current.state.host) : null));
  const openingRef = useRef(opening);
  openingRef.current = opening;
  useEffect(() => {
    if (!opening || visitRecorded) return;
    visitRecorded = true;
    recordVisit(opening.id, saved.current);
  }, [opening]);
  const greeting = () => (openingRef.current ? openingText(openingRef.current) : '');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(saved.current.speakReplies);
  const [talkMode, setTalkMode] = useState(false);
  const [voice, setVoice] = useState<VoiceStatus>('off');
  const [dictating, setDictating] = useState(false);
  const listenRef = useRef<ListenHandle | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  const talkRef = useRef(talkMode);
  talkRef.current = talkMode;
  const busyRef = useRef(false);

  useEffect(() => save(state, speakReplies), [state, speakReplies]);

  const listenForTalk = useRef<() => void>(() => {});

  const addGuide = useCallback(
    async (reply: Omit<GuideReply, 'state'>) => {
      const host = stateRef.current.host;
      const turn: Turn = { id: nextId(), role: 'guide', host, ...reply };
      setTurns((ts) => [...ts, turn]);
      if (talkRef.current || speakReplies) {
        setVoice('speaking');
        await speak(reply.text, HOSTS[host].voiceHints);
        if (talkRef.current) listenForTalk.current();
        else setVoice('off');
      }
    },
    [speakReplies],
  );

  const send = useCallback(
    async (raw: string, opts: { fromChip?: boolean } = {}) => {
      const text = raw.trim();
      if (!text || busyRef.current) return;
      busyRef.current = true;
      stopSpeaking();
      const current0 = () => stateRef.current;
      // The greeting the door showed becomes the first turn of the thread.
      const before: Turn[] = turnsRef.current.length
        ? turnsRef.current
        : greeting()
          ? [{ id: nextId(), role: 'guide', host: current0().host, text: greeting() }]
          : [];
      const withUser = [...before, { id: nextId(), role: 'user' as const, text }];
      turnsRef.current = withUser;
      setTurns(withUser);
      setDraft('');
      // Remember what they brought up, so a later visit can ask after it.
      const feeling = matchFeeling(text);
      if (feeling) stateRef.current = { ...stateRef.current, topic: feeling.name };
      const current = stateRef.current;
      if (feeling) setState(current);
      const earlier = before.filter((t) => t.role === 'user').map((t) => t.text).join(' ');

      try {
        // Chips that answer or ask go to the model too; only commands stay built in.
        void opts;
        if (!isCommand(current, text)) {
          setThinking(true);
          if (talkRef.current) setVoice('thinking');
          const history = [...before, { role: 'user' as const, text }].map((t) => ({ role: t.role, text: t.text }));
          const remote = await askRemote(history, current.current, current.host);
          setThinking(false);
          if (remote) {
            if (remote.offer_lesson) {
              const l = getSimpleLesson(remote.offer_lesson)!;
              const next: GuideState = { ...current, mode: { kind: 'offer', lesson: l.n } };
              setState(next);
              await addGuide({
                text: remote.reply,
                chips: [
                  { label: `Try lesson ${l.n}`, send: 'yes' },
                  { label: 'Tell me more', send: 'tell me more' },
                  { label: 'Not now', send: 'not now' },
                ],
                lesson: { n: l.n, title: `Lesson ${l.n}`, say: l.say },
              });
            } else {
              await addGuide({
                text: remote.reply,
                chips: [{ label: 'Suggest a practice', send: 'suggest a practice' }],
              });
            }
            return;
          }
        }
        const reply = respond(current, text, earlier);
        setState(reply.state);
        // A short pause reads as listening rather than a vending machine.
        setThinking(true);
        await new Promise((r) => setTimeout(r, opts.fromChip ? 250 : 450));
        setThinking(false);
        const { state: _s, ...rest } = reply;
        void _s;
        await addGuide(rest);
      } finally {
        busyRef.current = false;
      }
    },
    [addGuide],
  );

  // ── Voice ────────────────────────────────────────────────────────────────
  const startListening = useCallback(
    (onFinal: (t: string) => void) => {
      listenRef.current?.stop();
      const h = listen({
        onText: (t) => setDraft(t),
        onFinal: (t) => {
          listenRef.current = null;
          onFinal(t);
        },
        onError: (e) => {
          if (e === 'not-allowed' || e === 'service-not-allowed') {
            setTalkMode(false);
            setDictating(false);
            setVoice('off');
          }
        },
      });
      listenRef.current = h;
      return h !== null;
    },
    [],
  );

  listenForTalk.current = () => {
    if (!talkRef.current) return;
    setVoice('listening');
    startListening((t) => {
      if (!talkRef.current) return;
      if (t) void send(t);
      else {
        // Heard nothing: wait quietly and listen again.
        setTimeout(() => listenForTalk.current(), 400);
      }
    });
  };

  const toggleDictation = useCallback(() => {
    if (dictating) {
      listenRef.current?.stop();
      setDictating(false);
      return;
    }
    stopSpeaking();
    const ok = startListening((t) => {
      setDictating(false);
      if (t) setDraft(t);
    });
    setDictating(ok);
  }, [dictating, startListening]);

  const startTalk = useCallback(() => {
    stopSpeaking();
    setTalkMode(true);
    talkRef.current = true;
    if (turnsRef.current.length === 0) {
      void addGuide({ text: greeting(), chips: openingRef.current?.chips ?? [] });
    } else {
      listenForTalk.current();
    }
  }, [addGuide]);

  const endTalk = useCallback(() => {
    setTalkMode(false);
    talkRef.current = false;
    listenRef.current?.stop();
    stopSpeaking();
    setVoice('off');
  }, []);

  const toggleSpeakReplies = useCallback(() => {
    setSpeakReplies((v) => {
      if (v) stopSpeaking();
      return !v;
    });
  }, []);

  /** The once-only nudge when the page sits untouched. */
  const postIdle = useCallback(() => {
    if (turnsRef.current.length > 0) return;
    if (!openingRef.current) return;
    const first: Turn = { id: nextId(), role: 'guide', host: stateRef.current.host, text: greeting() };
    turnsRef.current = [first];
    setTurns([first]);
    void addGuide({
      text: 'Take your time. You can tap an answer below, or just type or talk.',
      chips: openingRef.current.chips,
    });
  }, [addGuide]);

  /** Switch who you're talking with; the new host says hello if a conversation is under way. */
  const setHost = useCallback(
    (host: HostId) => {
      if (stateRef.current.host === host) return;
      const next = { ...stateRef.current, host };
      stateRef.current = next;
      setState(next);
      saveChosen(host);
      if (turnsRef.current.length > 0) {
        const hi = [
          `Hi, it’s ${HOSTS[host].name}. I’ll take it from here. Go on whenever you’re ready.`,
          `${HOSTS[host].name} here. I’ve read what you said so far. Carry on.`,
          `Hello, I’m ${HOSTS[host].name}. Pick up wherever you like.`,
        ];
        void addGuide({ text: hi[Math.floor(Math.random() * hi.length)], chips: [] });
      } else {
        setOpening(pick(host, openingRef.current?.id));
      }
    },
    [addGuide],
  );

  /** The first choice of who to talk with; the host then opens. */
  const choose = useCallback((host: HostId) => {
    const next = { ...stateRef.current, host };
    stateRef.current = next;
    setState(next);
    saveChosen(host);
    setChosen(true);
    setOpening(pick(host));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = useCallback(() => {
    endTalk();
    setTurns([]);
    setState((s) => ({ ...s, mode: { kind: 'chat' } }));
    // Starting over starts with a different question.
    if (openingRef.current) setOpening(pick(stateRef.current.host, openingRef.current.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endTalk]);

  return {
    state,
    turns,
    draft,
    setDraft,
    thinking,
    send,
    speakReplies,
    toggleSpeakReplies,
    talkMode,
    startTalk,
    endTalk,
    voice,
    dictating,
    toggleDictation,
    canListen: canListen(),
    canSpeak: canSpeak(),
    postIdle,
    reset,
    setHost,
    chosen,
    choose,
    opening,
  };
}
