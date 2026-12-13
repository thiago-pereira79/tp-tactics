import type { BoardState, PlayerSymbol } from '@/src/domain/types';
import {
  WINNING_LINES,
  checkWinner,
  getAvailableMoves,
  getOpponentSymbol,
} from '@/src/engines/game/ticTacToe';

export const STRATEGIC_CELL_ORDER = [4, 0, 2, 6, 8, 1, 3, 5, 7] as const;
export const CORNER_CELLS = [0, 2, 6, 8] as const;
export const EDGE_CELLS = [1, 3, 5, 7] as const;

export function findImmediateWinningMoves(board: BoardState, symbol: PlayerSymbol): number[] {
  const available = getAvailableMoves(board);
  const wins: number[] = [];
  for (const cell of available) {
    const next = [...board];
    next[cell] = symbol;
    if (checkWinner(next)?.winner === symbol) {
      wins.push(cell);
    }
  }
  return wins;
}

export function findBlockingMoves(board: BoardState, symbol: PlayerSymbol): number[] {
  return findImmediateWinningMoves(board, getOpponentSymbol(symbol));
}

export function findForkMoves(board: BoardState, symbol: PlayerSymbol): number[] {
  const available = getAvailableMoves(board);
  const forks: number[] = [];

  for (const cell of available) {
    const next = [...board];
    next[cell] = symbol;
    // Skip if this move already wins immediately
    if (checkWinner(next)?.winner === symbol) continue;
    const followUpWins = findImmediateWinningMoves(next, symbol);
    if (followUpWins.length >= 2) {
      forks.push(cell);
    }
  }

  return forks;
}

/**
 * Evaluates a non-terminal board from `maximizingSymbol`'s perspective.
 * Considers unblocked 2-in-a-row threats, 1-in-a-row potential, and positional weights.
 */
export function evaluateHeuristic(board: BoardState, maximizingSymbol: PlayerSymbol): number {
  const opponent = getOpponentSymbol(maximizingSymbol);
  const win = checkWinner(board);
  if (win) {
    return win.winner === maximizingSymbol ? 100 : -100;
  }

  let score = 0;

  for (const [a, b, c] of WINNING_LINES) {
    const cells = [board[a], board[b], board[c]];
    let maxCount = 0;
    let oppCount = 0;
    for (const val of cells) {
      if (val === maximizingSymbol) maxCount++;
      else if (val === opponent) oppCount++;
    }

    if (maxCount > 0 && oppCount === 0) {
      score += maxCount === 2 ? 12 : 2;
    } else if (oppCount > 0 && maxCount === 0) {
      score -= oppCount === 2 ? 12 : 2;
    }
  }

  // Positional weights: center +3, corners +2, edges +1
  const weights = [2, 1, 2, 1, 3, 1, 2, 1, 2];
  for (let i = 0; i < 9; i++) {
    if (board[i] === maximizingSymbol) score += weights[i];
    else if (board[i] === opponent) score -= weights[i];
  }

  return score;
}

export function getPositionalPriorityMoves(board: BoardState): number[] {
  return STRATEGIC_CELL_ORDER.filter((cell) => board[cell] === null);
}
