export type StudyThreadMessage = {
  id: string;
  role: 'user' | 'guide';
  text: string;
};

import type { KeyboardEvent } from 'react';

export type StudyComposerProps = {
  text: string;
  canSend: boolean;
  placeholder: string;
  ariaLabel: string;
  onTextChange: (value: string) => void;
  onSend: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  registerComposerRef: (el: HTMLTextAreaElement | null) => void;
  autosizeComposer: (el: HTMLTextAreaElement | null) => void;
};
