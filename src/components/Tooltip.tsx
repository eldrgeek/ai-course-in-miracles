import { useId, useRef, useState, type ReactNode } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Tooltip — SOMA-APP-STANDARD §9. Replaces the native `title=` attribute
// (browser default ~500-700ms show delay, ~13px unstylable UA font, hover-
// only, no dark-theme awareness). Harvested near-verbatim from Playmaker's
// reference implementation (src/components/Tooltip.tsx, WQ-129), the
// standard's named reference impl — only the design-token classes changed
// (stage-* -> soma-*) so this vendors cleanly into any fork.
//
//   show delay: 120ms · hide delay: 60ms (pointer-travel grace) · text-sm
//   (~50% larger than native ~13px) · shows on hover AND keyboard focus ·
//   aria-describedby + role="tooltip" · Escape dismisses.
//
// Scope: label callouts only — every wrapped trigger must already have a
// visible label or icon; this augments, never replaces, that.
// ─────────────────────────────────────────────────────────────────────────────

const SHOW_DELAY_MS = 120;
const HIDE_DELAY_MS = 60;
const TEXT_SIZE_CLASS = 'text-sm';

type Placement = 'top' | 'bottom';

interface TooltipProps {
  label: string;
  children: ReactNode;
  placement?: Placement;
}

export default function Tooltip({ label, children, placement = 'top' }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; top: number; actual: Placement }>({
    left: 0,
    top: 0,
    actual: placement,
  });
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const id = useId();

  function clearTimers() {
    if (showTimer.current) clearTimeout(showTimer.current);
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }

  function computePosition(): { left: number; top: number; actual: Placement } {
    const el = wrapRef.current;
    if (!el) return { left: 0, top: 0, actual: placement };
    const r = el.getBoundingClientRect();
    const GAP = 8;
    const actual: Placement = placement === 'top' && r.top < 48 ? 'bottom' : placement;
    const top = actual === 'top' ? r.top - GAP : r.bottom + GAP;
    const left = r.left + r.width / 2;
    return { left, top, actual };
  }

  function scheduleShow() {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    showTimer.current = setTimeout(() => {
      setCoords(computePosition());
      setOpen(true);
    }, SHOW_DELAY_MS);
  }

  function scheduleHide() {
    if (showTimer.current) clearTimeout(showTimer.current);
    hideTimer.current = setTimeout(() => setOpen(false), HIDE_DELAY_MS);
  }

  function hideNow() {
    clearTimers();
    setOpen(false);
  }

  return (
    <span
      ref={wrapRef}
      className="relative inline-flex"
      onMouseEnter={scheduleShow}
      onMouseLeave={scheduleHide}
      onFocus={scheduleShow}
      onBlur={hideNow}
      onKeyDown={(e) => e.key === 'Escape' && hideNow()}
    >
      <span aria-describedby={open ? id : undefined} className="contents">
        {children}
      </span>
      {open && (
        <span
          id={id}
          role="tooltip"
          className={`fixed z-[70] max-w-xs -translate-x-1/2 rounded-lg border border-soma-accent/30 bg-soma-panel px-2.5 py-1.5 ${TEXT_SIZE_CLASS} font-medium leading-snug text-white shadow-lg ${
            coords.actual === 'top' ? '-translate-y-full' : ''
          }`}
          style={{ left: coords.left, top: coords.top }}
        >
          {label}
        </span>
      )}
    </span>
  );
}
