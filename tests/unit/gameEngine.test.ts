import { describe, expect, it } from 'vitest';
import {
  WINNING_LINES,
  applyMove,
  checkWinner,
  createEmptyBoard,
  createInitialGameState,
  getAvailableMoves,
  isValidMove,
  resignGame,
  resetGame,
  validateCustomBoard,
} from '@/src/engines/game/ticTacToe';

describe('TicTacToe Game Engine', () => {
  it('initializes a valid 9-cell empty board with X to start', () => {
    const state = createInitialGameState('match-1', 'X');
    expect(state.board).toHaveLength(9);
    expect(state.board.every((c) => c === null)).toBe(true);
    expect(state.currentTurn).toBe('X');
    expect(state.isGameOver).toBe(false);
    expect(getAvailableMoves(state.board)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('detects all 8 winning lines for both X and O', () => {
    for (const line of WINNING_LINES) {
      for (const sym of ['X', 'O'] as const) {
        const board = [...createEmptyBoard()];
        for (const idx of line) board[idx] = sym;
        const result = checkWinner(board);
        expect(result).not.toBeNull();
        expect(result?.winner).toBe(sym);
        expect(result?.line).toEqual(line);
      }
    }
  });

  it('enforces turn alternation, immutability, and rejects occupied or post-game moves', () => {
    const s0 = createInitialGameState('match-2', 'X');
    const s1 = applyMove(s0, 0);
    expect(s0.board[0]).toBeNull(); // Original state remains immutable
    expect(s1.board[0]).toBe('X');
    expect(s1.currentTurn).toBe('O');
    expect(isValidMove(s1, 0)).toBe(false);
    expect(() => applyMove(s1, 0)).toThrow();

    // Play to X win on top row [0,1,2]
    const s2 = applyMove(s1, 3);
    const s3 = applyMove(s2, 1);
    const s4 = applyMove(s3, 4);
    const s5 = applyMove(s4, 2);

    expect(s5.isGameOver).toBe(true);
    expect(s5.winner).toBe('X');
    expect(s5.winningLine).toEqual([0, 1, 2]);
    expect(isValidMove(s5, 5)).toBe(false);
    expect(() => applyMove(s5, 5)).toThrow();
  });

  it('correctly detects a draw when all 9 cells are filled with no winner', () => {
    // Sequence: X:0, O:4, X:8, O:1, X:7, O:6, X:2, O:5, X:3
    let state = createInitialGameState('match-draw', 'X');
    for (const cell of [0, 4, 8, 1, 7, 6, 2, 5, 3]) {
      state = applyMove(state, cell);
    }
    expect(state.isGameOver).toBe(true);
    expect(state.isDraw).toBe(true);
    expect(state.winner).toBeNull();
    expect(state.endReason).toBe('draw');
  });

  it('handles resignation and clean reset', () => {
    const s0 = createInitialGameState('match-resign', 'X');
    const s1 = applyMove(s0, 4);
    const resigned = resignGame(s1, 'O');
    expect(resigned.isGameOver).toBe(true);
    expect(resigned.winner).toBe('X');
    expect(resigned.endReason).toBe('resigned');
    expect(resigned.resignedBy).toBe('O');

    const fresh = resetGame('match-new', 'X');
    expect(fresh.matchId).toBe('match-new');
    expect(fresh.moves).toHaveLength(0);
    expect(fresh.isGameOver).toBe(false);
  });

  it('validates custom board parity and terminal states for AI Lab', () => {
    expect(validateCustomBoard(createEmptyBoard()).valid).toBe(true);
    expect(
      validateCustomBoard(['X', 'X', null, null, null, null, null, null, null]).reason
    ).toBe('turn_imbalance');
    expect(validateCustomBoard(['X', 'X', 'X', 'O', 'O', null, null, null, null]).reason).toBe(
      'already_terminal'
    );
  });
});
