import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { StudyThreadMessage } from './types';

export const GUIDE_STUB_REPLY = 'The guide is not connected yet.';

let nextId = 0;
function makeId(): string {
  nextId += 1;
  return `turn-${nextId}`;
}

export function useLocalThread() {
  const [messages, setMessages] = useState<StudyThreadMessage[]>([]);
  const [composerText, setComposerText] = useState('');
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  const autosizeComposer = useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return;
    const style = getComputedStyle(el);
    const lineHeight =
      Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.4 || 22;
    const padY =
      Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
    const maxHeight = Math.ceil(lineHeight * 6 + padY);
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, []);

  useEffect(() => {
    requestAnimationFrame(() => autosizeComposer(composerRef.current));
  }, [composerText, autosizeComposer]);

  const sendMessage = useCallback(() => {
    const trimmed = composerText.trim();
    if (!trimmed) return;
    const userMsg: StudyThreadMessage = { id: makeId(), role: 'user', text: trimmed };
    const guideMsg: StudyThreadMessage = {
      id: makeId(),
      role: 'guide',
      text: GUIDE_STUB_REPLY,
    };
    setMessages((prev) => [...prev, userMsg, guideMsg]);
    setComposerText('');
    requestAnimationFrame(() => autosizeComposer(composerRef.current));
  }, [autosizeComposer, composerText]);

  const handleComposerKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
      }
    },
    [sendMessage],
  );

  return {
    messages,
    composerText,
    setComposerText,
    sendMessage,
    handleComposerKeyDown,
    composerRef,
    registerComposerRef: (el: HTMLTextAreaElement | null) => {
      composerRef.current = el;
    },
    autosizeComposer,
    composerCanSend: composerText.trim().length > 0,
  };
}
