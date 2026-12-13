import type { DifficultyLevel, GameMode, MatchRecord } from '@/src/domain/types';

export interface DifficultyStats {
  difficulty: DifficultyLevel;
  total: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface ModeStats {
  mode: GameMode;
  total: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface TimelinePoint {
  index: number;
  matchId: string;
  dateLabel: string;
  cumulativeWinRate: number;
  result: 'win' | 'loss' | 'draw';
}

export interface ComputedStatistics {
  totalMatches: number;
  completedMatches: number;
  abandonedMatches: number;
  humanVsAiTotal: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  lossRate: number;
  drawRate: number;
  averageDurationMs: number;
  averageMoves: number;
  currentWinStreak: number;
  bestWinStreak: number;
  assistedMatches: number;
  unassistedMatches: number;
  byDifficulty: DifficultyStats[];
  byMode: ModeStats[];
  timeline: TimelinePoint[];
}

const DIFFICULTIES: readonly DifficultyLevel[] = [
  'beginner',
  'easy',
  'intermediate',
  'hard',
  'unbeatable',
];

const MODES: readonly GameMode[] = ['human-vs-ai', 'human-vs-human', 'ai-vs-ai', 'training'];

export function computeStatistics(matches: MatchRecord[]): ComputedStatistics {
  const completed = matches.filter((m) => m.status === 'completed');
  const abandoned = matches.filter((m) => m.status !== 'completed');

  // Primary win/loss/draw stats reflect Human vs. AI completed matches (with clear mode breakdown)
  const humanVsAiCompleted = completed.filter((m) => m.mode === 'human-vs-ai');
  const baseMatches = humanVsAiCompleted;

  let wins = 0;
  let losses = 0;
  let draws = 0;

  for (const m of baseMatches) {
    if (m.result === 'win') wins++;
    else if (m.result === 'loss') losses++;
    else draws++;
  }

  const hTotal = baseMatches.length;
  const winRate = hTotal > 0 ? (wins / hTotal) * 100 : 0;
  const lossRate = hTotal > 0 ? (losses / hTotal) * 100 : 0;
  const drawRate = hTotal > 0 ? (draws / hTotal) * 100 : 0;

  const totalDuration = completed.reduce((acc, m) => acc + m.durationMs, 0);
  const totalMoves = completed.reduce((acc, m) => acc + m.moveCount, 0);
  const averageDurationMs = completed.length > 0 ? totalDuration / completed.length : 0;
  const averageMoves = completed.length > 0 ? totalMoves / completed.length : 0;

  // Streaks calculated chronologically on Human vs. AI completed matches
  const chronologicalHumanAi = [...humanVsAiCompleted].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );

  let currentWinStreak = 0;
  let bestWinStreak = 0;
  let runningStreak = 0;

  for (const m of chronologicalHumanAi) {
    if (m.result === 'win') {
      runningStreak++;
      if (runningStreak > bestWinStreak) bestWinStreak = runningStreak;
    } else {
      runningStreak = 0;
    }
  }
  currentWinStreak = runningStreak;

  const assistedMatches = completed.filter((m) => m.assisted).length;
  const unassistedMatches = completed.length - assistedMatches;

  const byDifficulty: DifficultyStats[] = DIFFICULTIES.map((difficulty) => {
    const subset = humanVsAiCompleted.filter((m) => m.difficulty === difficulty);
    const dWins = subset.filter((m) => m.result === 'win').length;
    const dLosses = subset.filter((m) => m.result === 'loss').length;
    const dDraws = subset.filter((m) => m.result === 'draw').length;
    return {
      difficulty,
      total: subset.length,
      wins: dWins,
      losses: dLosses,
      draws: dDraws,
      winRate: subset.length > 0 ? (dWins / subset.length) * 100 : 0,
    };
  });

  const byMode: ModeStats[] = MODES.map((mode) => {
    const subset = completed.filter((m) => m.mode === mode);
    return {
      mode,
      total: subset.length,
      wins: subset.filter((m) => m.result === 'win').length,
      losses: subset.filter((m) => m.result === 'loss').length,
      draws: subset.filter((m) => m.result === 'draw').length,
    };
  });

  let cumWins = 0;
  const timeline: TimelinePoint[] = chronologicalHumanAi.map((m, idx) => {
    if (m.result === 'win') cumWins++;
    return {
      index: idx + 1,
      matchId: m.id,
      dateLabel: m.createdAt,
      cumulativeWinRate: (cumWins / (idx + 1)) * 100,
      result: m.result,
    };
  });

  return {
    totalMatches: matches.length,
    completedMatches: completed.length,
    abandonedMatches: abandoned.length,
    humanVsAiTotal: hTotal,
    wins,
    losses,
    draws,
    winRate,
    lossRate,
    drawRate,
    averageDurationMs,
    averageMoves,
    currentWinStreak,
    bestWinStreak,
    assistedMatches,
    unassistedMatches,
    byDifficulty,
    byMode,
    timeline,
  };
}
