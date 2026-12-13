import type {
  BoardState,
  MatchEndReason,
  MoveRecord,
  PlayerSymbol,
  StrategyGameEngine,
} from '@/src/domain/types';

export const BOARD_SIZE = 9;

export const WINNING_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

export interface WinnerCheckResult {
  winner: PlayerSymbol;
  line: readonly [number, number, number];
}

export interface TicTacToeState {
  matchId: string;
  board: BoardState;
  currentTurn: PlayerSymbol;
  firstPlayer: PlayerSymbol;
  moves: readonly MoveRecord[];
  winner: PlayerSymbol | null;
  winningLine: readonly [number, number, number] | null;
  isDraw: boolean;
  isGameOver: boolean;
  endReason: MatchEndReason | null;
  resignedBy: PlayerSymbol | null;
}

export class InvalidMoveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidMoveError';
  }
}

export function createEmptyBoard(): BoardState {
  return Object.freeze(Array<null>(BOARD_SIZE).fill(null));
}

export function getOpponentSymbol(symbol: PlayerSymbol): PlayerSymbol {
  return symbol === 'X' ? 'O' : 'X';
}

export function createInitialGameState(
  matchId: string,
  firstPlayer: PlayerSymbol = 'X',
  initialBoard?: BoardState
): TicTacToeState {
  const board = initialBoard ? Object.freeze([...initialBoard]) : createEmptyBoard();
  const winResult = checkWinner(board);
  const full = isBoardFull(board);
  const isDraw = !winResult && full;
  const isGameOver = Boolean(winResult || isDraw);

  return {
    matchId,
    board,
    currentTurn: firstPlayer,
    firstPlayer,
    moves: Object.freeze([]),
    winner: winResult ? winResult.winner : null,
    winningLine: winResult ? winResult.line : null,
    isDraw,
    isGameOver,
    endReason: winResult ? 'win' : isDraw ? 'draw' : null,
    resignedBy: null,
  };
}

export function getAvailableMoves(board: BoardState): number[] {
  const available: number[] = [];
  for (let i = 0; i < BOARD_SIZE; i++) {
    if (board[i] === null) {
      available.push(i);
    }
  }
  return available;
}

export function isBoardFull(board: BoardState): boolean {
  for (let i = 0; i < BOARD_SIZE; i++) {
    if (board[i] === null) {
      return false;
    }
  }
  return true;
}

export function checkWinner(board: BoardState): WinnerCheckResult | null {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    const cellA = board[a];
    if (cellA !== null && cellA === board[b] && cellA === board[c]) {
      return { winner: cellA, line };
    }
  }
  return null;
}

export function isValidMove(state: TicTacToeState, cell: number): boolean {
  if (state.isGameOver) return false;
  if (!Number.isInteger(cell) || cell < 0 || cell >= BOARD_SIZE) return false;
  return state.board[cell] === null;
}

export interface MoveMeta {
  playerId?: string;
  playerLabel?: string;
  timestampOffsetMs?: number;
  aiMetrics?: MoveRecord['aiMetrics'];
}

export function applyMove(
  state: TicTacToeState,
  cell: number,
  meta: MoveMeta = {}
): TicTacToeState {
  if (state.isGameOver) {
    throw new InvalidMoveError('Cannot play a move after the match has ended.');
  }
  if (!Number.isInteger(cell) || cell < 0 || cell >= BOARD_SIZE) {
    throw new InvalidMoveError(`Invalid cell index: ${String(cell)}.`);
  }
  if (state.board[cell] !== null) {
    throw new InvalidMoveError(`Cell ${cell} is already occupied.`);
  }

  const nextBoardMutable = [...state.board];
  nextBoardMutable[cell] = state.currentTurn;
  const nextBoard = Object.freeze(nextBoardMutable);

  const moveRecord: MoveRecord = {
    moveNumber: state.moves.length + 1,
    symbol: state.currentTurn,
    playerId: meta.playerId ?? state.currentTurn,
    playerLabel: meta.playerLabel ?? state.currentTurn,
    cell,
    timestampOffsetMs: meta.timestampOffsetMs ?? 0,
    ...(meta.aiMetrics ? { aiMetrics: meta.aiMetrics } : {}),
  };

  const winResult = checkWinner(nextBoard);
  const full = isBoardFull(nextBoard);
  const isDraw = !winResult && full;
  const isGameOver = Boolean(winResult || isDraw);

  return {
    ...state,
    board: nextBoard,
    currentTurn: isGameOver ? state.currentTurn : getOpponentSymbol(state.currentTurn),
    moves: Object.freeze([...state.moves, moveRecord]),
    winner: winResult ? winResult.winner : null,
    winningLine: winResult ? winResult.line : null,
    isDraw,
    isGameOver,
    endReason: winResult ? 'win' : isDraw ? 'draw' : null,
  };
}

export function resignGame(
  state: TicTacToeState,
  resigningSymbol: PlayerSymbol
): TicTacToeState {
  if (state.isGameOver) {
    return state;
  }
  const winner = getOpponentSymbol(resigningSymbol);
  return {
    ...state,
    winner,
    winningLine: null,
    isDraw: false,
    isGameOver: true,
    endReason: 'resigned',
    resignedBy: resigningSymbol,
  };
}

export function resetGame(
  newMatchId: string,
  firstPlayer: PlayerSymbol = 'X'
): TicTacToeState {
  return createInitialGameState(newMatchId, firstPlayer);
}

export interface BoardValidationResult {
  valid: boolean;
  reason: 'ok' | 'invalid_length' | 'turn_imbalance' | 'already_terminal';
  nextTurn: PlayerSymbol;
  xCount: number;
  oCount: number;
  winner: WinnerCheckResult | null;
  isDraw: boolean;
}

/**
 * Validates any custom 3x3 board state assuming X always plays first.
 */
export function validateCustomBoard(board: BoardState): BoardValidationResult {
  if (board.length !== BOARD_SIZE) {
    return {
      valid: false,
      reason: 'invalid_length',
      nextTurn: 'X',
      xCount: 0,
      oCount: 0,
      winner: null,
      isDraw: false,
    };
  }

  let xCount = 0;
  let oCount = 0;
  for (const cell of board) {
    if (cell === 'X') xCount++;
    else if (cell === 'O') oCount++;
  }

  // Standard Tic-Tac-Toe parity: X moves first, so xCount === oCount or xCount === oCount + 1
  if (!(xCount === oCount || xCount === oCount + 1)) {
    return {
      valid: false,
      reason: 'turn_imbalance',
      nextTurn: xCount <= oCount ? 'X' : 'O',
      xCount,
      oCount,
      winner: null,
      isDraw: false,
    };
  }

  const winner = checkWinner(board);
  const full = isBoardFull(board);
  const isDraw = !winner && full;
  const nextTurn: PlayerSymbol = xCount === oCount ? 'X' : 'O';

  if (winner || isDraw) {
    return {
      valid: false,
      reason: 'already_terminal',
      nextTurn,
      xCount,
      oCount,
      winner,
      isDraw,
    };
  }

  return {
    valid: true,
    reason: 'ok',
    nextTurn,
    xCount,
    oCount,
    winner: null,
    isDraw: false,
  };
}

export function cellToRowCol(cell: number): { row: number; col: number } {
  return {
    row: Math.floor(cell / 3) + 1,
    col: (cell % 3) + 1,
  };
}

export function formatCellCoordinate(cell: number): string {
  const cols = ['A', 'B', 'C'];
  const row = Math.floor(cell / 3) + 1;
  const col = cols[cell % 3] ?? '?';
  return `${col}${row}`;
}

export const ticTacToeEngineDescriptor: StrategyGameEngine<TicTacToeState, number> = {
  gameId: 'tic-tac-toe',
  displayName: 'Tic-Tac-Toe',
  getAvailableMoves: (state) => getAvailableMoves(state.board),
  isValidMove,
  applyMove: (state, move, timestampOffsetMs = 0) =>
    applyMove(state, move, { timestampOffsetMs }),
  isTerminal: (state) => state.isGameOver,
};
