import type {
  DifficultyLevel,
  PlayerSymbol,
  SupportedLocale,
  ThemePreference,
  UserPreferences,
} from '@/src/domain/types';

export const PREFS_STORAGE_KEY = 'tp_tactics_prefs_v1';
export const TRAINING_STORAGE_KEY = 'tp_tactics_training_v1';
export const AI_LAB_VISITED_KEY = 'tp_tactics_ailab_explored_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  schemaVersion: 1,
  playerName: '',
  language: 'pt-BR',
  theme: 'light',
  preferredSymbol: 'X',
  starterPreference: 'human',
  defaultDifficulty: 'intermediate',
  soundEnabled: true,
  soundVolume: 0.65,
  aiVisualDelayMs: 420,
  matchPlaybackSpeed: 1,
  animationsEnabled: true,
  reducedMotionOverride: false,
  showAiInsights: false,
  smartHintsEnabled: false,
};

const VALID_THEMES: readonly ThemePreference[] = ['light', 'dark', 'system'];
const VALID_SYMBOLS: readonly (PlayerSymbol | 'random')[] = ['X', 'O', 'random'];
const VALID_STARTERS: readonly ('human' | 'ai' | 'random')[] = ['human', 'ai', 'random'];
const VALID_DIFFICULTIES: readonly DifficultyLevel[] = [
  'beginner',
  'easy',
  'intermediate',
  'hard',
  'unbeatable',
];

export function sanitizePreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;

  const rawName = typeof obj.playerName === 'string' ? obj.playerName.trim().slice(0, 24) : '';
  const playerName = rawName === 'Strategist' ? '' : rawName;

  const language: SupportedLocale = 'pt-BR';

  const theme = VALID_THEMES.includes(obj.theme as ThemePreference)
    ? (obj.theme as ThemePreference)
    : DEFAULT_PREFERENCES.theme;

  const preferredSymbol = VALID_SYMBOLS.includes(
    obj.preferredSymbol as PlayerSymbol | 'random'
  )
    ? (obj.preferredSymbol as PlayerSymbol | 'random')
    : DEFAULT_PREFERENCES.preferredSymbol;

  const starterPreference = VALID_STARTERS.includes(
    obj.starterPreference as 'human' | 'ai' | 'random'
  )
    ? (obj.starterPreference as 'human' | 'ai' | 'random')
    : DEFAULT_PREFERENCES.starterPreference;

  const defaultDifficulty = VALID_DIFFICULTIES.includes(
    obj.defaultDifficulty as DifficultyLevel
  )
    ? (obj.defaultDifficulty as DifficultyLevel)
    : DEFAULT_PREFERENCES.defaultDifficulty;

  const soundVolume =
    typeof obj.soundVolume === 'number' && Number.isFinite(obj.soundVolume)
      ? Math.max(0, Math.min(1, obj.soundVolume))
      : DEFAULT_PREFERENCES.soundVolume;

  const aiVisualDelayMs =
    typeof obj.aiVisualDelayMs === 'number' && Number.isFinite(obj.aiVisualDelayMs)
      ? Math.max(0, Math.min(1500, Math.round(obj.aiVisualDelayMs)))
      : DEFAULT_PREFERENCES.aiVisualDelayMs;

  const matchPlaybackSpeed =
    typeof obj.matchPlaybackSpeed === 'number' &&
    [0.5, 1, 2, 4].includes(obj.matchPlaybackSpeed)
      ? obj.matchPlaybackSpeed
      : DEFAULT_PREFERENCES.matchPlaybackSpeed;

  return {
    schemaVersion: 1,
    playerName,
    language,
    theme,
    preferredSymbol,
    starterPreference,
    defaultDifficulty,
    soundEnabled:
      typeof obj.soundEnabled === 'boolean'
        ? obj.soundEnabled
        : DEFAULT_PREFERENCES.soundEnabled,
    soundVolume,
    aiVisualDelayMs,
    matchPlaybackSpeed,
    animationsEnabled:
      typeof obj.animationsEnabled === 'boolean'
        ? obj.animationsEnabled
        : DEFAULT_PREFERENCES.animationsEnabled,
    reducedMotionOverride:
      typeof obj.reducedMotionOverride === 'boolean'
        ? obj.reducedMotionOverride
        : DEFAULT_PREFERENCES.reducedMotionOverride,
    showAiInsights:
      typeof obj.showAiInsights === 'boolean'
        ? obj.showAiInsights
        : DEFAULT_PREFERENCES.showAiInsights,
    smartHintsEnabled:
      typeof obj.smartHintsEnabled === 'boolean'
        ? obj.smartHintsEnabled
        : DEFAULT_PREFERENCES.smartHintsEnabled,
  };
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return sanitizePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    const sanitized = sanitizePreferences(prefs);
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Graceful no-op when storage quota or private browsing restricts localStorage
  }
}

export function resetAppPreferences(): UserPreferences {
  try {
    window.localStorage.removeItem(PREFS_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return { ...DEFAULT_PREFERENCES };
}

export function loadCompletedTrainingIds(): string[] {
  try {
    const raw = window.localStorage.getItem(TRAINING_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveCompletedTrainingIds(ids: string[]): void {
  try {
    const unique = Array.from(new Set(ids));
    window.localStorage.setItem(TRAINING_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // Ignore
  }
}

export function markAiLabExplored(): void {
  try {
    window.localStorage.setItem(AI_LAB_VISITED_KEY, 'true');
  } catch {
    // Ignore
  }
}

export function hasExploredAiLab(): boolean {
  try {
    return window.localStorage.getItem(AI_LAB_VISITED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function clearAppLocalStorageKeys(): void {
  try {
    window.localStorage.removeItem(PREFS_STORAGE_KEY);
    window.localStorage.removeItem(TRAINING_STORAGE_KEY);
    window.localStorage.removeItem(AI_LAB_VISITED_KEY);
  } catch {
    // Ignore
  }
}
