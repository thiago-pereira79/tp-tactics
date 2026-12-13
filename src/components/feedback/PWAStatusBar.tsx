import React from 'react';
import { WifiOff, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useApp } from '@/src/app/AppContext';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';

export const PWAFeedbackLayer: React.FC = () => {
  const { t, toasts, dismissToast } = useApp();
  const isOnline = useOnlineStatus();
  useRegisterSW();

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="mx-4 mb-[max(1rem,env(safe-area-inset-bottom))] w-fit max-w-[calc(100%-2rem)] flex items-center gap-2 rounded-xl border-2 border-[var(--color-ink-edge)] bg-[var(--color-yellow-soft)] px-3.5 py-2 text-xs font-bold text-[var(--color-text-primary)] shadow-[0_3px_0_var(--color-ink-edge)]"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{t.common.offlineBadge}</span>
        </div>
      )}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] sm:w-auto pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl border-2 border-[var(--color-ink-edge)] bg-[var(--color-surface)] px-4 py-2.5 text-sm font-bold shadow-[0_4px_0_var(--color-ink-edge)]"
            >
              <span className="text-[var(--color-text-primary)]">{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label={t.common.close}
                className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
};
