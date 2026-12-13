import type {
  AIDecisionMetrics,
  BoardState,
  CandidateEvaluation,
  PlayerSymbol,
  ReasoningKey,
} from '@/src/domain/types';
import {
  CORNER_CELLS,
  findBlockingMoves,
  findForkMoves,
  findImmediateWinningMoves,
} from '@/src/engines/ai/heuristic';

export interface ReasoningContext {
  board: BoardState;
  aiSymbol: PlayerSymbol;
  chosenCell: number;
  chosenScore: number;
  usedRandomness: boolean;
  threatsDetected: number[];
  winningOpportunities: number[];
  isDepthComplete: boolean;
}

export function determineReasoningKey(ctx: ReasoningContext): ReasoningKey {
  if (ctx.usedRandomness) {
    return 'random_level_move';
  }
  if (ctx.winningOpportunities.includes(ctx.chosenCell)) {
    return 'immediate_win';
  }
  if (ctx.threatsDetected.includes(ctx.chosenCell)) {
    return 'block_threat';
  }

  const aiForks = findForkMoves(ctx.board, ctx.aiSymbol);
  if (aiForks.includes(ctx.chosenCell)) {
    return 'create_fork';
  }

  const opponentSymbol: PlayerSymbol = ctx.aiSymbol === 'X' ? 'O' : 'X';
  const oppForks = findForkMoves(ctx.board, opponentSymbol);
  if (oppForks.includes(ctx.chosenCell)) {
    return 'block_fork';
  }

  if (ctx.isDepthComplete) {
    if (ctx.chosenScore > 0) return 'forced_win_sequence';
    if (ctx.chosenScore === 0) return 'guaranteed_draw_line';
    if (ctx.chosenScore < 0) return 'delay_inevitable_loss';
  }

  if (ctx.chosenCell === 4) {
    return 'center_control';
  }

  if ((CORNER_CELLS as readonly number[]).includes(ctx.chosenCell)) {
    return 'corner_control';
  }

  return 'heuristic_best';
}

export function determineLossRisk(
  threatsDetected: number[],
  chosenCell: number,
  chosenScore: number,
  isExactTerminal: boolean
): AIDecisionMetrics['lossRisk'] {
  if (isExactTerminal) {
    if (chosenScore < 0) return 'inevitable';
    if (chosenScore >= 0) return 'none';
  }
  if (threatsDetected.length > 1 && !threatsDetected.includes(chosenCell)) {
    return 'high';
  }
  if (threatsDetected.length > 0 && !threatsDetected.includes(chosenCell)) {
    return 'high';
  }
  if (threatsDetected.length === 1 && threatsDetected.includes(chosenCell)) {
    return 'low';
  }
  return 'moderate';
}

export function buildCandidateSummary(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  rawCandidates: Omit<CandidateEvaluation, 'isImmediateWin' | 'isImmediateBlock'>[]
): {
  candidates: CandidateEvaluation[];
  winningOpportunities: number[];
  threatsDetected: number[];
} {
  const winningOpportunities = findImmediateWinningMoves(board, aiSymbol);
  const threatsDetected = findBlockingMoves(board, aiSymbol);

  const candidates: CandidateEvaluation[] = rawCandidates.map((c) => ({
    ...c,
    isImmediateWin: winningOpportunities.includes(c.cell),
    isImmediateBlock: threatsDetected.includes(c.cell),
  }));

  return {
    candidates,
    winningOpportunities,
    threatsDetected,
  };
}
