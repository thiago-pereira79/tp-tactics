import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { MatchRecord, UserPreferences } from '@/src/domain/types';
import { getDictionary } from '@/src/i18n';
import type { TranslationDictionary } from '@/src/i18n/types';
import { audioService } from '@/src/services/audio';
import { getAllMatchRecords, saveMatchRecord } from '@/src/storage/indexedDb';
import {
  loadPreferences,
  resetAppPreferences,
  savePreferences,
} from '@/src/storage/preferences';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface AppContextValue {
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resetPreferences: () => void;
  t: TranslationDictionary;
  matches: MatchRecord[];
  activeMatchInProgress: boolean;
  setActiveMatchInProgress: (active: boolean) => void;
  recordMatch: (match: MatchRecord) => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [activeMatchInProgress, setActiveMatchInProgress] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toastTimersRef = useRef<number[]>([]);
  const t = useMemo(() => getDictionary('pt-BR'), []);

  useEffect(() => {
    return () => {
      for (const timerId of toastTimersRef.current) {
        window.clearTimeout(timerId);
      }
      toastTimersRef.current = [];
    };
  }, []);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    const timerId = window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
      toastTimersRef.current = toastTimersRef.current.filter((tId) => tId !== timerId);
    }, 3500);
    toastTimersRef.current.push(timerId);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Apply Playful Retro theme metadata, language, and reduced-motion preference
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark');

    if (preferences.reducedMotionOverride || !preferences.animationsEnabled) {
      root.classList.add('reduced-motion');
    } else {
      root.classList.remove('reduced-motion');
    }

    root.lang = 'pt-BR';
    document.title = t.meta.title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', t.meta.description);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', '#FFF9ED');
    }
  }, [preferences.reducedMotionOverride, preferences.animationsEnabled, t]);

  // Sync audio service preferences
  useEffect(() => {
    audioService.configure(preferences.soundEnabled, preferences.soundVolume);
  }, [preferences.soundEnabled, preferences.soundVolume]);

  // Preserve existing IndexedDB history non-destructively
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const loadedMatches = await getAllMatchRecords();
      if (!active) return;
      setMatches(loadedMatches);
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next: UserPreferences = { ...prev, ...patch, language: 'pt-BR' };
      savePreferences(next);
      return next;
    });
  }, []);

  const resetPreferences = useCallback(() => {
    const fresh = resetAppPreferences();
    setPreferences(fresh);
  }, []);

  const recordMatch = useCallback(async (match: MatchRecord) => {
    await saveMatchRecord(match);
    const updated = await getAllMatchRecords();
    setMatches(updated);
  }, []);

  const value: AppContextValue = {
    preferences,
    updatePreferences,
    resetPreferences,
    t,
    matches,
    activeMatchInProgress,
    setActiveMatchInProgress,
    recordMatch,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider.');
  }
  return ctx;
}
