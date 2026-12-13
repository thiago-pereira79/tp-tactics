import type {
  AIDecisionMetrics,
  BoardState,
  CandidateEvaluation,
  DifficultyLevel,
  PlayerSymbol,
} from '@/src/domain/types';
import { runAlphaBeta } from '@/src/engines/ai/alphaBeta';
import { evaluateHeuristic, getPositionalPriorityMoves } from '@/src/engines/ai/heuristic';
import {
  buildCandidateSummary,
  determineLossRisk,
  determineReasoningKey,
} from '@/src/engines/ai/insights';
import {
  defaultRandomSource,
  pickRandomMove,
  type RandomSource,
} from '@/src/engines/ai/random';
import { getAvailableMoves } from '@/src/engines/game/ticTacToe';

/**
 * Selects an AI move across the 5 distinct difficulty tiers using real algorithms
 * and authentic instrumentation. Supports injectable RNG for deterministic testing.
 */
export function chooseAIMove(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  difficulty: DifficultyLevel,
  rng: RandomSource = defaultRandomSource
): AIDecisionMetrics {
  const available = getAvailableMoves(board);
  if (available.length === 0) {
    throw new Error('Cannot choose AI move on a full board.');
  }

  switch (difficulty) {
    case 'beginner':
      return runBeginner(board, aiSymbol, rng);
    case 'easy':
      return runEasy(board, aiSymbol, rng);
    case 'intermediate':
      return runIntermediate(board, aiSymbol, rng);
    case 'hard':
      return runHard(board, aiSymbol);
    case 'unbeatable':
      return runAlphaBeta(board, aiSymbol, {
        maxDepth: 9,
        difficulty: 'unbeatable',
      }).metrics;
  }
}

function runBeginner(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  rng: RandomSource
): AIDecisionMetrics {
  const start = performance.now();
  const available = getAvailableMoves(board);
  const chosenCell = pickRandomMove(board, rng);

  const rawCandidates: Omit<CandidateEvaluation, 'isImmediateWin' | 'isImmediateBlock'>[] =
    available.map((cell) => ({
      cell,
      score: 0,
      boundType: 'exact',
      depthEvaluated: 0,
    }));

  const { candidates, winningOpportunities, threatsDetected } = buildCandidateSummary(
    board,
    aiSymbol,
    rawCandidates
  );

  const executionTimeMs = Math.max(0.01, performance.now() - start);
  return {
    algorithm: 'random',
    difficulty: 'beginner',
    nodesExplored: available.length,
    terminalStatesEvaluated: 0,
    maxDepthReached: 1,
    prunedBranches: 0,
    executionTimeMs,
    chosenCell,
    chosenScore: 0,
    candidates,
    threatsDetected,
    winningOpportunities,
    lossRisk: determineLossRisk(threatsDetected, chosenCell, 0, false),
    reasoningKey: 'random_level_move',
    usedRandomness: true,
  };
}

function runEasy(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  rng: RandomSource
): AIDecisionMetrics {
  const start = performance.now();
  const available = getAvailableMoves(board);

  // Evaluate 1-ply heuristic for each move
  const evaluated = available.map((cell) => {
    const next = [...board];
    next[cell] = aiSymbol;
    return {
      cell,
      score: evaluateHeuristic(next, aiSymbol),
    };
  });

  const { candidates, winningOpportunities, threatsDetected } = buildCandidateSummary(
    board,
    aiSymbol,
    evaluated.map((e) => ({
      cell: e.cell,
      score: e.score,
      boundType: 'exact',
      depthEvaluated: 1,
    }))
  );

  // 45% probability of making a non-optimal / random move
  const shouldPlaySuboptimal = rng() < 0.45;
  let chosenCell: number;
  let chosenScore: number;
  let usedRandomness = false;

  if (shouldPlaySuboptimal && available.length > 1) {
    chosenCell = pickRandomMove(board, rng);
    chosenScore = evaluated.find((e) => e.cell === chosenCell)?.score ?? 0;
    usedRandomness = true;
  } else if (winningOpportunities.length > 0) {
    chosenCell = winningOpportunities[0];
    chosenScore = evaluated.find((e) => e.cell === chosenCell)?.score ?? 100;
  } else {
    const sorted = [...evaluated].sort((a, b) => b.score - a.score);
    chosenCell = sorted[0].cell;
    chosenScore = sorted[0].score;
  }

  const executionTimeMs = Math.max(0.01, performance.now() - start);
  const reasoningKey = determineReasoningKey({
    board,
    aiSymbol,
    chosenCell,
    chosenScore,
    usedRandomness,
    threatsDetected,
    winningOpportunities,
    isDepthComplete: false,
  });

  return {
    algorithm: 'heuristic-noisy',
    difficulty: 'easy',
    nodesExplored: available.length,
    terminalStatesEvaluated: winningOpportunities.length,
    maxDepthReached: 1,
    prunedBranches: 0,
    executionTimeMs,
    chosenCell,
    chosenScore,
    candidates,
    threatsDetected,
    winningOpportunities,
    lossRisk: determineLossRisk(threatsDetected, chosenCell, chosenScore, false),
    reasoningKey,
    usedRandomness,
  };
}

function runIntermediate(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  rng: RandomSource
): AIDecisionMetrics {
  const start = performance.now();
  const available = getAvailableMoves(board);

  const evaluated = available.map((cell) => {
    const next = [...board];
    next[cell] = aiSymbol;
    return {
      cell,
      score: evaluateHeuristic(next, aiSymbol),
    };
  });

  const { candidates, winningOpportunities, threatsDetected } = buildCandidateSummary(
    board,
    aiSymbol,
    evaluated.map((e) => ({
      cell: e.cell,
      score: e.score,
      boundType: 'exact',
      depthEvaluated: 1,
    }))
  );

  let chosenCell: number;
  if (winningOpportunities.length > 0) {
    // 1. Always take immediate win
    chosenCell = winningOpportunities[0];
  } else if (threatsDetected.length > 0) {
    // 2. Always block immediate defeat
    chosenCell = threatsDetected[0];
  } else {
    // 3. Strategic positional priority (center > corners > edges), with controlled tie selection among equal tier cells
    const priorityMoves = getPositionalPriorityMoves(board);
    const topCell = priorityMoves[0];
    if (topCell === 4) {
      chosenCell = 4;
    } else {
      // Group equally ranked corners or edges
      const corners = priorityMoves.filter((c) => c === 0 || c === 2 || c === 6 || c === 8);
      if (corners.length > 0) {
        chosenCell = corners[Math.floor(rng() * corners.length) % corners.length];
      } else {
        chosenCell =
          priorityMoves[Math.floor(rng() * priorityMoves.length) % priorityMoves.length];
      }
    }
  }

  const chosenScore = evaluated.find((e) => e.cell === chosenCell)?.score ?? 0;
  const executionTimeMs = Math.max(0.01, performance.now() - start);
  const reasoningKey = determineReasoningKey({
    board,
    aiSymbol,
    chosenCell,
    chosenScore,
    usedRandomness: false,
    threatsDetected,
    winningOpportunities,
    isDepthComplete: false,
  });

  return {
    algorithm: 'heuristic-tactical',
    difficulty: 'intermediate',
    nodesExplored: available.length,
    terminalStatesEvaluated: winningOpportunities.length + threatsDetected.length,
    maxDepthReached: 1,
    prunedBranches: 0,
    executionTimeMs,
    chosenCell,
    chosenScore,
    candidates,
    threatsDetected,
    winningOpportunities,
    lossRisk: determineLossRisk(threatsDetected, chosenCell, chosenScore, false),
    reasoningKey,
    usedRandomness: false,
  };
}

function runHard(board: BoardState, aiSymbol: PlayerSymbol): AIDecisionMetrics {
  // Depth-limited Minimax (depth 3) with heuristic evaluation on non-terminal leaves.
  // Strong tactical lookahead (spots 2-move combinations and forks), yet leaves room
  // for human victory in deep multi-branch traps.
  return runAlphaBeta(board, aiSymbol, {
    maxDepth: 3,
    difficulty: 'hard',
  }).metrics;
}
