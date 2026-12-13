import type {
  AchievementDefinition,
  AchievementProgress,
  MatchRecord,
  UnlockedAchievement,
} from '@/src/domain/types';
import { computeStatistics } from '@/src/services/statistics';

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'first-move', iconKey: 'first-move', target: 1 },
  { id: 'first-victory', iconKey: 'first-victory', target: 1 },
  { id: 'strategic-mind', iconKey: 'strategic-mind', target: 1 },
  { id: 'machine-breaker', iconKey: 'machine-breaker', target: 1 },
  { id: 'perfect-defense', iconKey: 'perfect-defense', target: 1 },
  { id: 'winning-streak', iconKey: 'winning-streak', target: 5 },
  { id: 'ai-explorer', iconKey: 'ai-explorer', target: 1 },
  { id: 'master-strategist', iconKey: 'master-strategist', target: 6 },
  { id: 'human-intelligence', iconKey: 'human-intelligence', target: 10 },
  { id: 'the-observer', iconKey: 'the-observer', target: 1 },
] as const;

export interface AchievementContext {
  matches: MatchRecord[];
  unlockedRecords: UnlockedAchievement[];
  completedTrainingIds: string[];
  aiLabExplored: boolean;
}

export function evaluateAchievements(ctx: AchievementContext): {
  progressList: AchievementProgress[];
  newlyUnlocked: UnlockedAchievement[];
} {
  const completed = ctx.matches.filter((m) => m.status === 'completed');
  const humanVsAiCompleted = completed.filter((m) => m.mode === 'human-vs-ai');
  const humanVsAiWins = humanVsAiCompleted.filter((m) => m.result === 'win');
  const stats = computeStatistics(ctx.matches);

  const unlockedMap = new Map<string, string>();
  for (const item of ctx.unlockedRecords) {
    unlockedMap.set(item.id, item.unlockedAt);
  }

  const nowIso = new Date().toISOString();
  const newlyUnlocked: UnlockedAchievement[] = [];

  const progressMap: Record<string, number> = {
    'first-move': Math.min(1, completed.length),
    'first-victory': Math.min(1, humanVsAiWins.length),
    'strategic-mind': Math.min(
      1,
      humanVsAiWins.filter((m) => m.difficulty === 'intermediate' || m.difficulty === 'hard')
        .length
    ),
    'machine-breaker': Math.min(
      1,
      humanVsAiWins.filter((m) => m.difficulty === 'hard').length
    ),
    'perfect-defense': Math.min(
      1,
      humanVsAiCompleted.filter((m) => m.difficulty === 'unbeatable' && m.result === 'draw')
        .length
    ),
    'winning-streak': Math.min(5, stats.bestWinStreak),
    'ai-explorer': ctx.aiLabExplored ? 1 : 0,
    'master-strategist': Math.min(6, ctx.completedTrainingIds.length),
    'human-intelligence': Math.min(10, humanVsAiWins.length),
    'the-observer': Math.min(1, completed.filter((m) => m.mode === 'ai-vs-ai').length),
  };

  const progressList: AchievementProgress[] = ACHIEVEMENTS.map((def) => {
    const current = progressMap[def.id] ?? 0;
    const existingDate = unlockedMap.get(def.id) ?? null;
    const isNowUnlocked = Boolean(existingDate) || current >= def.target;
    let unlockedAt = existingDate;

    if (!existingDate && current >= def.target) {
      unlockedAt = nowIso;
      newlyUnlocked.push({ id: def.id, unlockedAt: nowIso });
    }

    return {
      ...def,
      current,
      unlocked: isNowUnlocked,
      unlockedAt,
    };
  });

  return { progressList, newlyUnlocked };
}
