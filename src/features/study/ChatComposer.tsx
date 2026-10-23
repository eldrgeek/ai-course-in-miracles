import DictationButton from '@/components/voice/DictationButton';
import type { StudyComposerProps } from './types';

export default function ChatComposer({
  text,
  canSend,
  placeholder,
  ariaLabel,
  onTextChange,
  onSend,
  onKeyDown,
  registerComposerRef,
  autosizeComposer,
}: StudyComposerProps) {
  return (
    <div className="cm-composer-wrap study-composer">
      <div className="cm-composer-shell">
        <form
          className="cm-composer"
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
        >
          <div className="cm-composer-text-wrap">
            <textarea
              value={text}
              rows={1}
              placeholder={placeholder}
              aria-label={ariaLabel}
              data-testid="study-composer"
              onChange={(e) => {
                onTextChange(e.target.value);
                autosizeComposer(e.target);
              }}
              onKeyDown={onKeyDown}
              ref={(el) => {
                registerComposerRef(el);
                autosizeComposer(el);
              }}
            />
          </div>
          <div className="cm-composer-actions">
            <DictationButton
              testId="composer-dictate"
              fallback="none"
              onText={(spoken) => {
                const base = text.replace(/\s+$/, '');
                onTextChange(base ? `${base} ${spoken}` : spoken);
              }}
            />
            <button
              type="submit"
              className={`cm-send${canSend ? ' cm-send--ready' : ''}`}
              disabled={!canSend}
              aria-label="Send message"
              data-testid="study-send"
            >
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M12 19V5M6 11l6-6 6 6" />
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
