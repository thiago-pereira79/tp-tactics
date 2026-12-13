import { describe, expect, it } from 'vitest';
import type { BoardState, PlayerSymbol } from '@/src/domain/types';
import { runAlphaBeta } from '@/src/engines/ai/alphaBeta';
import { chooseAIMove } from '@/src/engines/ai/difficulty';
import { runMinimax } from '@/src/engines/ai/minimax';
import { createSeededRandom } from '@/src/engines/ai/random';
import {
  checkWinner,
  createEmptyBoard,
  getAvailableMoves,
  getOpponentSymbol,
  isBoardFull,
} from '@/src/engines/game/ticTacToe';

describe('AI Engine — Algorithms, Difficulties & Exhaustive Unbeatable Verification', () => {
  it('takes immediate winning moves on Intermediate, Hard, and Unbeatable', () => {
    const board: BoardState = ['X', 'X', null, 'O', 'O', null, null, null, null];
    for (const diff of ['intermediate', 'hard', 'unbeatable'] as const) {
      const decision = chooseAIMove(board, 'X', diff, createSeededRandom(42));
      expect(decision.chosenCell).toBe(2);
      expect(decision.reasoningKey).toBe('immediate_win');
    }
  });

  it('blocks immediate opponent winning threats on Intermediate, Hard, and Unbeatable', () => {
    const board: BoardState = ['X', 'X', null, 'O', null, null, null, null, null];
    for (const diff of ['intermediate', 'hard', 'unbeatable'] as const) {
      const decision = chooseAIMove(board, 'O', diff, createSeededRandom(42));
      expect(decision.chosenCell).toBe(2);
      expect(decision.reasoningKey).toBe('block_threat');
    }
  });

  it('produces identical strategic optimal scores between Classic Minimax and Alpha-Beta Pruning while pruning nodes', () => {
    const scenarios: { board: BoardState; turn: PlayerSymbol }[] = [
      { board: [null, null, null, null, 'X', null, null, null, null], turn: 'O' },
      { board: ['X', 'O', null, null, 'X', null, null, null, 'O'], turn: 'X' },
      { board: ['X', null, 'O', null, 'O', null, null, null, 'X'], turn: 'X' },
    ];

    for (const sc of scenarios) {
      const mm = runMinimax(sc.board, sc.turn, { maxDepth: 9 });
      const ab = runAlphaBeta(sc.board, sc.turn, { maxDepth: 9 });

      expect(ab.metrics.chosenScore).toBe(mm.metrics.chosenScore);
      expect(ab.metrics.nodesExplored).toBeLessThanOrEqual(mm.metrics.nodesExplored);
      expect(ab.metrics.prunedBranches).toBeGreaterThan(0);
      expect(ab.metrics.executionTimeMs).toBeGreaterThan(0);
    }
  });

  it('Beginner uses controlled RNG deterministically and never claims fake strategy', () => {
    const board: BoardState = ['X', 'X', null, null, 'O', null, null, null, null];
    const r1 = chooseAIMove(board, 'O', 'beginner', createSeededRandom(12345));
    const r2 = chooseAIMove(board, 'O', 'beginner', createSeededRandom(12345));
    expect(r1.chosenCell).toBe(r2.chosenCell);
    expect(r1.usedRandomness).toBe(true);
    expect(r1.reasoningKey).toBe('random_level_move');
  });

  it('differentiates Intermediate from Unbeatable in a classic fork trap', () => {
    // X at 0, O at 4, X at 8 -> O must play an edge (1, 3, 5, 7) to survive;
    // Intermediate prefers corners and falls into X's fork!
    const board: BoardState = ['X', null, null, null, 'O', null, null, null, 'X'];
    const intermediateMove = chooseAIMove(board, 'O', 'intermediate', createSeededRandom(7));
    const unbeatableMove = chooseAIMove(board, 'O', 'unbeatable');

    expect([0, 2, 6, 8]).toContain(intermediateMove.chosenCell);
    expect([1, 3, 5, 7]).toContain(unbeatableMove.chosenCell);
    expect(unbeatableMove.chosenScore).toBe(0);
  });

  it('AI vs AI Unbeatable vs Unbeatable always ends in a draw', () => {
    let board: BoardState = createEmptyBoard();
    let turn: PlayerSymbol = 'X';

    while (!checkWinner(board) && !isBoardFull(board)) {
      const res = chooseAIMove(board, turn, 'unbeatable');
      const next = [...board];
      next[res.chosenCell] = turn;
      board = next;
      turn = getOpponentSymbol(turn);
    }

    expect(checkWinner(board)).toBeNull();
    expect(isBoardFull(board)).toBe(true);
  });

  it('EXHAUSTIVE PROOF: Unbeatable AI NEVER loses any valid move sequence (AI plays first AND AI plays second)', () => {
    // Exhaustively explore EVERY possible human reply across the entire game tree!
    function verifyNoLosses(
      board: BoardState,
      currentTurn: PlayerSymbol,
      aiSymbol: PlayerSymbol
    ): number {
      const win = checkWinner(board);
      if (win) {
        expect(win.winner).not.toBe(getOpponentSymbol(aiSymbol));
        return 1;
      }
      if (isBoardFull(board)) {
        return 1;
      }

      if (currentTurn === aiSymbol) {
        const aiDecision = chooseAIMove(board, aiSymbol, 'unbeatable');
        const next = [...board];
        next[aiDecision.chosenCell] = aiSymbol;
        return verifyNoLosses(next, getOpponentSymbol(aiSymbol), aiSymbol);
      } else {
        let terminalCount = 0;
        for (const humanCell of getAvailableMoves(board)) {
          const next = [...board];
          next[humanCell] = currentTurn;
          terminalCount += verifyNoLosses(next, aiSymbol, aiSymbol);
        }
        return terminalCount;
      }
    }

    // Case 1: AI starts as X
    const gamesAiFirst = verifyNoLosses(createEmptyBoard(), 'X', 'X');
    // Case 2: Human starts as X, AI plays second as O
    const gamesAiSecond = verifyNoLosses(createEmptyBoard(), 'X', 'O');

    expect(gamesAiFirst).toBeGreaterThan(0);
    expect(gamesAiSecond).toBeGreaterThan(0);
  });
});
