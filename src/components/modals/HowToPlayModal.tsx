import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useApp } from '@/src/app/AppContext';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

const MiniBoardExample: React.FC<{
  cells: ('X' | 'O' | null)[];
  highlight?: number[];
  strike?: { x1: number; y1: number; x2: number; y2: number; color: string };
  label: string;
}> = ({ cells, highlight = [], strike, label }) => {
  const hi = new Set(highlight);
  return (
    <div className="w-full min-w-0 flex flex-col items-center gap-1.5">
      <div className="relative w-full max-w-[5.5rem] aspect-square p-[min(0.375rem,6%)] rounded-xl bg-[var(--color-board-frame)] border-2 border-[var(--color-ink-edge)] grid grid-cols-3 grid-rows-3 gap-1">
        {cells.map((cell, idx) => (
          <div
            key={idx}
            className={`rounded-md flex items-center justify-center text-xs leading-none font-extrabold ${
              hi.has(idx)
                ? 'bg-[var(--color-surface-elevated)] border border-[var(--color-ink-edge)]'
                : 'bg-[var(--color-board-cell)]'
            }`}
          >
            {cell === 'X' && (
              <span className="text-[var(--color-papaya-hover)] font-[var(--font-display)]">
                X
              </span>
            )}
            {cell === 'O' && (
              <span className="text-[var(--color-success)] font-[var(--font-display)]">O</span>
            )}
          </div>
        ))}
        {strike && (
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <line
              x1={strike.x1}
              y1={strike.y1}
              x2={strike.x2}
              y2={strike.y2}
              stroke={strike.color}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
      <span className="text-xs font-bold text-[var(--color-text-secondary)] text-center">
        {label}
      </span>
    </div>
  );
};

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ open, onClose }) => {
  const { t } = useApp();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevActive = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !panelRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !panelRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
      prevActive?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center tp-dialog bg-[var(--color-scrim)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tp-help-modal-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="@container w-full max-w-md max-h-[min(90dvh,100%)] overflow-y-auto overscroll-contain tp-toy-frame p-[14px] min-[320px]:p-[20px] sm:p-[24px] space-y-4 sm:space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-end gap-2 sm:gap-3 min-w-0 @max-[11rem]:flex-wrap-reverse">
          <h2
            id="tp-help-modal-title"
            className="mr-auto min-w-0 font-[var(--font-display)] text-lg min-[300px]:text-xl sm:text-[length:var(--text-h2)] font-semibold leading-tight text-[var(--color-text-primary)] break-words"
          >
            {t.help.title}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-ink-edge)] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm font-semibold text-[var(--color-text-secondary)] leading-relaxed">
          {t.help.intro}
        </p>

        <ol className="space-y-2.5">
          {t.help.rules.map((rule, idx) => (
            <li
              key={idx}
              className="flex @max-[9rem]:flex-col items-start gap-2.5 rounded-xl bg-[var(--color-bg-primary)] border border-[var(--color-border)] p-3 text-sm font-semibold text-[var(--color-text-primary)]"
            >
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--color-yellow)] border border-[var(--color-ink-edge)] text-xs font-extrabold shrink-0">
                {idx + 1}
              </span>
              <span className="min-w-0">{rule}</span>
            </li>
          ))}
        </ol>

        <div className="space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--color-text-muted)]">
            {t.help.examplesTitle}
          </h3>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,4.5rem),1fr))] gap-3 min-[300px]:gap-2 py-2.5 px-2.5 rounded-2xl bg-[var(--color-bg-primary)] border border-[var(--color-border)]">
            <MiniBoardExample
              cells={['X', 'X', 'X', 'O', 'O', null, null, null, null]}
              highlight={[0, 1, 2]}
              strike={{ x1: 12, y1: 18, x2: 88, y2: 18, color: '#F25430' }}
              label={t.help.exampleRow}
            />
            <MiniBoardExample
              cells={['O', 'X', null, 'X', 'O', null, null, 'X', 'O']}
              highlight={[0, 4, 8]}
              strike={{ x1: 14, y1: 14, x2: 86, y2: 86, color: '#498A22' }}
              label={t.help.exampleDiag}
            />
            <MiniBoardExample
              cells={['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']}
              label={t.help.exampleDraw}
            />
          </div>
        </div>

        <p className="text-xs font-semibold text-[var(--color-text-muted)] leading-relaxed">
          {t.help.keyboardTip}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 px-4 @max-[9rem]:px-1 rounded-xl border-2 border-[var(--color-ink-edge)] bg-[var(--color-accent)] text-sm font-extrabold text-[var(--color-accent-text)] shadow-[0_3px_0_var(--color-ink-edge)] hover:bg-[var(--color-accent-hover)] active:translate-y-[1px] transition-all"
        >
          {t.help.gotIt}
        </button>
      </div>
    </div>
  );
};
