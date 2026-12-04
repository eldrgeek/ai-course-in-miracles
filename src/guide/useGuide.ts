// The conversation: built-in engine, model function, device memory and voice,
// behind one hook the page renders. Talk mode loops listen → answer → speak →
// listen, like a phone call, until the person ends it.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getSimpleLesson,
  isCommand,
  openingChips,
  respond,
  type Chip,
  type GuideReply,
  type GuideState,
} from './engine';
import { askRemote } from './remote';
import { canListen, canSpeak, listen, speak, stopSpeaking, type ListenHandle } from './speech';
import { loadSaved, save } from './store';
import { HOSTS, HOST_QUESTION, hostGreeting, type HostId } from './host';

export const greetingText = (h: HostId) => `${hostGreeting(h).join(' ')} ${HOST_QUESTION}`;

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
        : [{ id: nextId(), role: 'guide', host: current0().host, text: greetingText(current0().host) }];
      const withUser = [...before, { id: nextId(), role: 'user' as const, text }];
      turnsRef.current = withUser;
      setTurns(withUser);
      setDraft('');
      const current = stateRef.current;
      const earlier = before.filter((t) => t.role === 'user').map((t) => t.text).join(' ');

      try {
        if (!opts.fromChip && !isCommand(current, text)) {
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
      void addGuide({ text: greetingText(stateRef.current.host), chips: openingChips(stateRef.current) });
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
    const greeting: Turn = { id: nextId(), role: 'guide', host: stateRef.current.host, text: greetingText(stateRef.current.host) };
    turnsRef.current = [greeting];
    setTurns([greeting]);
    void addGuide({
      text: 'Take your time. You can tap an answer below, or just type or talk.',
      chips: openingChips(stateRef.current),
    });
  }, [addGuide]);

  /** Switch who you're talking with; the new host says hello if a conversation is under way. */
  const setHost = useCallback(
    (host: HostId) => {
      if (stateRef.current.host === host) return;
      const next = { ...stateRef.current, host };
      stateRef.current = next;
      setState(next);
      if (turnsRef.current.length > 0) {
        void addGuide({ text: `Hi, it’s ${HOSTS[host].name}. I’ll take it from here. Go on whenever you’re ready.`, chips: [] });
      }
    },
    [addGuide],
  );

  const reset = useCallback(() => {
    endTalk();
    setTurns([]);
    setState((s) => ({ ...s, mode: { kind: 'chat' } }));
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
  };
}
