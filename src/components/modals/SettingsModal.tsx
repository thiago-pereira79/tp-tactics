import React, { useEffect, useRef } from 'react';
import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type { PlayerSymbol } from '@/src/domain/types';
import { useApp } from '@/src/app/AppContext';
import { SymbolO, SymbolX } from '@/src/components/ui/TacticalSymbols';
import { audioService } from '@/src/services/audio';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onApplyMatchDefaults?: (
    symbol: PlayerSymbol | 'random',
    starter: 'human' | 'ai' | 'random'
  ) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  onApplyMatchDefaults,
}) => {
  const { preferences, updatePreferences, resetPreferences, t } = useApp();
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

    // Ao girar a tela ou abrir o teclado, mantenha o campo de edição no painel.
    const revealInput = () => {
      const field = document.activeElement;
      if (field instanceof HTMLInputElement && panelRef.current?.contains(field)) {
        field.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }
    };
    window.addEventListener('resize', revealInput);
    window.visualViewport?.addEventListener('resize', revealInput);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('resize', revealInput);
      window.visualViewport?.removeEventListener('resize', revealInput);
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
      prevActive?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSymbolChange = (sym: PlayerSymbol) => {
    audioService.playClick();
    updatePreferences({ preferredSymbol: sym });
    onApplyMatchDefaults?.(sym, preferences.starterPreference);
  };

  const handleStarterChange = (starter: 'human' | 'ai' | 'random') => {
    audioService.playClick();
    updatePreferences({ starterPreference: starter });
    onApplyMatchDefaults?.(preferences.preferredSymbol, starter);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center tp-dialog bg-[var(--color-scrim)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tp-settings-modal-title"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="@container w-full max-w-md max-h-[min(90dvh,100%)] overflow-y-auto overscroll-contain tp-toy-frame p-[14px] min-[320px]:p-[20px] sm:p-[24px] space-y-4 sm:space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-end gap-2 sm:gap-3 min-w-0 @max-[11rem]:flex-wrap-reverse">
          <h2
            id="tp-settings-modal-title"
            className="mr-auto min-w-0 font-[var(--font-display)] text-lg min-[300px]:text-xl sm:text-[length:var(--text-h2)] font-semibold leading-tight text-[var(--color-text-primary)] break-words"
          >
            {t.settings.title}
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

        <div className="space-y-4 min-w-0">
          {/* Player Name */}
          <div className="space-y-1.5 min-w-0">
            <label
              htmlFor="tp-settings-name"
              className="block text-sm font-bold text-[var(--color-text-primary)]"
            >
              {t.settings.playerName}
            </label>
            <input
              id="tp-settings-name"
              type="text"
              maxLength={24}
              value={preferences.playerName}
              placeholder={t.settings.playerNamePlaceholder}
              onChange={(e) => updatePreferences({ playerName: e.target.value })}
              className="w-full scroll-my-2 min-w-0 min-h-[44px] rounded-xl border-2 border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)]"
            />
          </div>

          {/* Preferred Symbol */}
          <div className="space-y-1.5 min-w-0">
            <span className="block text-sm font-bold text-[var(--color-text-primary)]">
              {t.settings.preferredSymbol}
            </span>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,4.5rem),1fr))] gap-2.5">
              {(['X', 'O'] as const).map((sym) => {
                const active =
                  preferences.preferredSymbol === sym ||
                  (preferences.preferredSymbol === 'random' && sym === 'X');
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => handleSymbolChange(sym)}
                    aria-pressed={active}
                    className={`min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 font-bold text-sm transition-all ${
                      active
                        ? sym === 'X'
                          ? 'bg-[var(--color-papaya-soft)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)] shadow-[0_3px_0_var(--color-ink-edge)]'
                          : 'bg-[var(--color-green-soft)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)] shadow-[0_3px_0_var(--color-ink-edge)]'
                        : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
                    }`}
                  >
                    {sym === 'X' ? (
                      <SymbolX
                        className="w-5 h-5 text-[var(--color-papaya-symbol)] shrink-0"
                        strokeWidth={10}
                      />
                    ) : (
                      <SymbolO
                        className="w-5 h-5 text-[var(--color-green-symbol)] shrink-0"
                        strokeWidth={10}
                      />
                    )}
                    <span>{sym}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Who Starts */}
          <div className="space-y-1.5 min-w-0">
            <span className="block text-sm font-bold text-[var(--color-text-primary)]">
              {t.settings.whoStarts}
            </span>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,4.75rem),1fr))] gap-2">
              {(
                [
                  { id: 'human', label: t.settings.starterYou },
                  { id: 'ai', label: t.settings.starterAi },
                  { id: 'random', label: t.settings.starterRandom },
                ] as const
              ).map((opt) => {
                const active = preferences.starterPreference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleStarterChange(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[44px] py-2 px-2 sm:px-2.5 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all leading-tight ${
                      active
                        ? 'bg-[var(--color-yellow)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)] shadow-[0_3px_0_var(--color-ink-edge)]'
                        : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound + Volume */}
          <div className="rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-bg-primary)] p-[12px] min-[320px]:p-[14px] space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <span className="inline-flex items-center gap-2 @max-[9rem]:flex-wrap text-sm font-bold text-[var(--color-text-primary)] min-w-0">
                {preferences.soundEnabled ? (
                  <Volume2
                    className="w-4 h-4 text-[var(--color-papaya-ink)] shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <VolumeX
                    className="w-4 h-4 text-[var(--color-text-muted)] shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span className="min-w-0">{t.settings.sound}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-label={t.settings.sound}
                aria-checked={preferences.soundEnabled}
                onClick={() => updatePreferences({ soundEnabled: !preferences.soundEnabled })}
                className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl border-2 text-xs font-extrabold transition-colors max-w-full ${
                  preferences.soundEnabled
                    ? 'bg-[var(--color-green)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)]'
                    : 'bg-[var(--color-surface)] border-[var(--color-border-strong)] text-[var(--color-text-secondary)]'
                }`}
              >
                {preferences.soundEnabled ? t.settings.on : t.settings.off}
              </button>
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[var(--color-text-secondary)]">
                <label htmlFor="tp-settings-volume">{t.settings.volume}</label>
                <span className="tp-mono-num">
                  {Math.round(preferences.soundVolume * 100)}%
                </span>
              </div>
              <input
                id="tp-settings-volume"
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={!preferences.soundEnabled}
                value={Math.round(preferences.soundVolume * 100)}
                onChange={(e) =>
                  updatePreferences({ soundVolume: Number(e.target.value) / 100 })
                }
                className="w-full min-h-[32px] accent-[var(--color-papaya-ink)] disabled:opacity-45 cursor-pointer"
              />
            </div>
          </div>

          {/* Animations Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-bg-primary)] p-[12px] min-[320px]:p-[14px] min-w-0">
            <span className="text-sm font-bold text-[var(--color-text-primary)]">
              {t.settings.animations}
            </span>
            <button
              type="button"
              role="switch"
              aria-label={t.settings.animations}
              aria-checked={preferences.animationsEnabled}
              onClick={() =>
                updatePreferences({ animationsEnabled: !preferences.animationsEnabled })
              }
              className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl border-2 text-xs font-extrabold transition-colors max-w-full ${
                preferences.animationsEnabled
                  ? 'bg-[var(--color-green)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-border-strong)] text-[var(--color-text-secondary)]'
              }`}
            >
              {preferences.animationsEnabled ? t.settings.on : t.settings.off}
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              resetPreferences();
              onApplyMatchDefaults?.('X', 'human');
            }}
            className="inline-flex items-center gap-1.5 @max-[9rem]:flex-wrap @max-[9rem]:justify-center min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.settings.resetDefaults}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border-2 border-[var(--color-ink-edge)] bg-[var(--color-accent)] text-sm font-extrabold text-[var(--color-accent-text)] shadow-[0_3px_0_var(--color-ink-edge)] hover:bg-[var(--color-accent-hover)] active:translate-y-[1px] transition-all max-w-full @max-[9rem]:px-1"
          >
            {t.settings.done}
          </button>
        </div>
      </div>
    </div>
  );
};
