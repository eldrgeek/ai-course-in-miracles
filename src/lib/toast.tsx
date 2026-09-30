import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Toast — the shared action-feedback primitive for SOMA-APP-STANDARD §10
// ("action feedback / no silent success"). Filed-not-built in Playmaker
// (SOMA-APP-STANDARD.md §10's "Filed, not built" note) — this is the first
// build of the shared primitive the standard calls for.
//
// Contract: any background work triggered by a user action gets a transient,
// named acknowledgment. Call `toast("New character added.")` right after the
// action resolves. Toasts stack (most recent at top), self-clear after a
// duration, and never require a dismiss click (though Escape/click-to-dismiss
// is offered for accessibility, it's optional, not required).
//
// Usage:
//   const { toast } = useToast();
//   await createCharacter(name);
//   toast(`${name} added.`);
//   // or, for a failure: toast('Could not save — retry?', { kind: 'error' })
// ─────────────────────────────────────────────────────────────────────────────

export type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastOptions {
  kind?: ToastKind;
  /** ms before auto-clear. Default 3200 — long enough to read, short enough not to pile up. */
  durationMs?: number;
}

interface ToastContextValue {
  toast: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    setItems((cur) => cur.filter((t) => t.id !== id));
    const t = timers.current.get(id);
    if (t) clearTimeout(t);
    timers.current.delete(id);
  }, []);

  const toast = useCallback(
    (message: string, options?: ToastOptions) => {
      const id = nextId++;
      const kind = options?.kind ?? 'success';
      const durationMs = options?.durationMs ?? 3200;
      setItems((cur) => [...cur, { id, message, kind }]);
      const timer = setTimeout(() => dismiss(id), durationMs);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-4 right-4 z-[9999] flex flex-col-reverse gap-2 pointer-events-none"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            onClick={() => dismiss(t.id)}
            className={
              'pointer-events-auto min-w-[220px] max-w-sm rounded-lg px-4 py-3 text-sm shadow-lg cursor-pointer ' +
              'border transition-opacity ' +
              (t.kind === 'error'
                ? 'bg-red-950 border-red-700 text-red-100'
                : t.kind === 'info'
                  ? 'bg-soma-panel border-soma-accent/40 text-white'
                  : 'bg-soma-panel border-emerald-600/50 text-white')
            }
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast() must be called inside <ToastProvider>');
  return ctx;
}
