import React, { useRef } from 'react';
import type { BoardState, PlayerSymbol } from '@/src/domain/types';
import { cellToRowCol } from '@/src/engines/game/ticTacToe';
import { useApp } from '@/src/app/AppContext';
import { interpolate } from '@/src/i18n';
import { SymbolO, SymbolX } from '@/src/components/ui/TacticalSymbols';

interface TacticalBoardProps {
  board: BoardState;
  onCellClick?: (cell: number) => void;
  disabled?: boolean;
  winningLine?: readonly [number, number, number] | null;
  winner?: PlayerSymbol | null;
  isDraw?: boolean;
  currentTurn?: PlayerSymbol;
  lastMoveCell?: number | null;
  sizeClass?: string;
  boardLabel?: string;
  celebrate?: boolean;
}

const LINE_COORDS: Record<string, { x1: number; y1: number; x2: number; y2: number }> = {
  '0,1,2': { x1: 11, y1: 17.5, x2: 89, y2: 17.5 },
  '3,4,5': { x1: 11, y1: 50, x2: 89, y2: 50 },
  '6,7,8': { x1: 11, y1: 82.5, x2: 89, y2: 82.5 },
  '0,3,6': { x1: 17.5, y1: 11, x2: 17.5, y2: 89 },
  '1,4,7': { x1: 50, y1: 11, x2: 50, y2: 89 },
  '2,5,8': { x1: 82.5, y1: 11, x2: 82.5, y2: 89 },
  '0,4,8': { x1: 13, y1: 13, x2: 87, y2: 87 },
  '2,4,6': { x1: 87, y1: 13, x2: 13, y2: 87 },
};

const CONFETTI_PIECES = [
  {
    tx: '-115px',
    ty: '-95px',
    rot: '130deg',
    color: '#FF7657',
    shape: 'circle',
    left: '25%',
    top: '25%',
  },
  {
    tx: '110px',
    ty: '-100px',
    rot: '-160deg',
    color: '#A6CE72',
    shape: 'square',
    left: '75%',
    top: '25%',
  },
  {
    tx: '-130px',
    ty: '20px',
    rot: '200deg',
    color: '#F5A9BF',
    shape: 'triangle',
    left: '20%',
    top: '55%',
  },
  {
    tx: '130px',
    ty: '15px',
    rot: '-120deg',
    color: '#FFD65A',
    shape: 'circle',
    left: '80%',
    top: '55%',
  },
  {
    tx: '-60px',
    ty: '-125px',
    rot: '90deg',
    color: '#FFD65A',
    shape: 'square',
    left: '42%',
    top: '18%',
  },
  {
    tx: '65px',
    ty: '-120px',
    rot: '-95deg',
    color: '#F5A9BF',
    shape: 'circle',
    left: '58%',
    top: '18%',
  },
  {
    tx: '-85px',
    ty: '95px',
    rot: '160deg',
    color: '#A6CE72',
    shape: 'circle',
    left: '30%',
    top: '78%',
  },
  {
    tx: '88px',
    ty: '95px',
    rot: '-145deg',
    color: '#FF7657',
    shape: 'square',
    left: '70%',
    top: '78%',
  },
  {
    tx: '0px',
    ty: '-132px',
    rot: '180deg',
    color: '#A6CE72',
    shape: 'triangle',
    left: '50%',
    top: '14%',
  },
  {
    tx: '-105px',
    ty: '-45px',
    rot: '-110deg',
    color: '#F5A9BF',
    shape: 'square',
    left: '18%',
    top: '38%',
  },
  {
    tx: '108px',
    ty: '-45px',
    rot: '145deg',
    color: '#FF7657',
    shape: 'triangle',
    left: '82%',
    top: '38%',
  },
] as const;

export const TacticalBoard: React.FC<TacticalBoardProps> = ({
  board,
  onCellClick,
  disabled = false,
  winningLine = null,
  winner = null,
  isDraw = false,
  currentTurn = 'X',
  lastMoveCell = null,
  sizeClass = 'w-full max-w-[400px]',
  boardLabel,
  celebrate = false,
}) => {
  const { t, preferences } = useApp();
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const winningSet = winningLine ? new Set<number>(winningLine) : null;
  const lineKey = winningLine ? winningLine.join(',') : null;
  const strike = lineKey ? LINE_COORDS[lineKey] : null;
  const animate = preferences.animationsEnabled && !preferences.reducedMotionOverride;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    let targetIndex: number | null = null;

    switch (e.key) {
      case 'ArrowUp':
        targetIndex = ((row + 2) % 3) * 3 + col;
        break;
      case 'ArrowDown':
        targetIndex = ((row + 1) % 3) * 3 + col;
        break;
      case 'ArrowLeft':
        targetIndex = row * 3 + ((col + 2) % 3);
        break;
      case 'ArrowRight':
        targetIndex = row * 3 + ((col + 1) % 3);
        break;
      default:
        return;
    }

    if (targetIndex !== null) {
      e.preventDefault();
      cellRefs.current[targetIndex]?.focus();
    }
  };

  return (
    <div
      className={`relative aspect-square mx-auto select-none ${sizeClass}`}
      role="grid"
      aria-label={boardLabel ?? t.game.boardLabel}
    >
      {/* Subtle Geometric Confetti on Victory */}
      {celebrate && animate && winner && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 overflow-x-clip"
        >
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              style={
                {
                  left: piece.left,
                  top: piece.top,
                  backgroundColor: piece.shape !== 'triangle' ? piece.color : 'transparent',
                  borderBottomColor: piece.shape === 'triangle' ? piece.color : undefined,
                  '--tx': piece.tx,
                  '--ty': piece.ty,
                  '--rot': piece.rot,
                } as React.CSSProperties
              }
              className={`absolute tp-animate-confetti ${
                piece.shape === 'circle'
                  ? 'w-3 h-3 rounded-full'
                  : piece.shape === 'square'
                    ? 'w-2.5 h-2.5 rounded-[3px]'
                    : 'w-0 h-0 border-l-[6px] border-r-[6px] border-b-[11px] border-l-transparent border-r-transparent'
              }`}
            />
          ))}
        </div>
      )}

      {/* Sunny Yellow Playful Retro Toy Frame */}
      <div className="grid grid-rows-3 gap-[10px] sm:gap-[14px] w-full h-full p-[min(14px,6.5%)] sm:p-[min(16px,6.5%)] rounded-[28px] bg-[var(--color-board-frame)] border-[3px] border-[var(--color-ink-edge)] shadow-[var(--shadow-board)]">
        {[0, 3, 6].map((start) => (
          <div key={start} role="row" className="grid grid-cols-3 gap-[10px] sm:gap-[14px]">
            {board.slice(start, start + 3).map((cellValue, column) => {
              const index = start + column;
              const { row, col } = cellToRowCol(index);
              const isOccupied = cellValue !== null;
              const isWinningCell = winningSet ? winningSet.has(index) : false;
              const isLastMove = lastMoveCell === index;
              const canInteract = Boolean(onCellClick) && !disabled && !isOccupied;

              // Accessibility labels use internal row/col only — zero visual grid coordinates
              const ariaLabel = isOccupied
                ? interpolate(t.game.cellLabelOccupied, {
                    row,
                    col,
                    symbol: cellValue,
                  })
                : interpolate(t.game.cellLabelEmpty, { row, col });

              // Coral Papaya for X, Apple Green for O
              const symbolColorClass =
                cellValue === 'X'
                  ? 'text-[var(--color-papaya-symbol)]'
                  : cellValue === 'O'
                    ? 'text-[var(--color-green-symbol)]'
                    : '';

              const winningBgClass =
                isWinningCell && winner === 'X'
                  ? 'bg-[var(--color-papaya-soft)] border-[var(--color-papaya-symbol)]'
                  : isWinningCell && winner === 'O'
                    ? 'bg-[var(--color-green-soft)] border-[var(--color-green-symbol)]'
                    : isDraw
                      ? 'bg-[var(--color-surface)] border-[var(--color-border-strong)] opacity-90'
                      : 'bg-[var(--color-board-cell)] border-[var(--color-border)]';

              return (
                <button
                  key={index}
                  ref={(el) => {
                    cellRefs.current[index] = el;
                  }}
                  type="button"
                  role="gridcell"
                  aria-label={ariaLabel}
                  aria-disabled={!canInteract}
                  onClick={() => {
                    if (canInteract && onCellClick) {
                      onCellClick(index);
                    }
                  }}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  className={`group relative flex items-center justify-center rounded-2xl border-2 transition-transform duration-150 min-h-[44px] min-w-[44px] shadow-[0_4px_0_var(--color-board-cell-shadow)] ${winningBgClass} ${
                    isWinningCell && animate ? 'tp-animate-win-tile' : ''
                  } ${
                    isLastMove && !isWinningCell && !isDraw
                      ? 'ring-2 ring-[var(--color-pink)] ring-offset-1 ring-offset-[var(--color-board-frame)]'
                      : ''
                  } ${
                    canInteract
                      ? 'cursor-pointer hover:bg-[var(--color-cell-hover)] hover:-translate-y-0.5 active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-board-cell-shadow)]'
                      : 'cursor-default'
                  }`}
                >
                  {/* Subtle hover preview piece on empty interactive tiles */}
                  {canInteract && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-25 transition-opacity duration-150 ${
                        currentTurn === 'X'
                          ? 'text-[var(--color-papaya-symbol)]'
                          : 'text-[var(--color-green-symbol)]'
                      }`}
                    >
                      {currentTurn === 'X' ? (
                        <SymbolX
                          className="w-11 h-11 sm:w-12 sm:h-12 max-w-full max-h-full"
                          strokeWidth={8}
                        />
                      ) : (
                        <SymbolO
                          className="w-11 h-11 sm:w-12 sm:h-12 max-w-full max-h-full"
                          strokeWidth={8}
                        />
                      )}
                    </span>
                  )}

                  {cellValue === 'X' && (
                    <SymbolX
                      animate={animate}
                      strokeWidth={10}
                      className={`w-12 h-12 sm:w-14 sm:h-14 max-w-full max-h-full ${symbolColorClass}`}
                    />
                  )}
                  {cellValue === 'O' && (
                    <SymbolO
                      animate={animate}
                      strokeWidth={10}
                      className={`w-12 h-12 sm:w-14 sm:h-14 max-w-full max-h-full ${symbolColorClass}`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Animated SVG strike-through overlay on winning line */}
      {strike && (
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-10"
        >
          <line
            x1={strike.x1}
            y1={strike.y1}
            x2={strike.x2}
            y2={strike.y2}
            stroke={
              winner === 'X' ? 'var(--color-papaya-symbol)' : 'var(--color-green-symbol)'
            }
            strokeWidth="3.2"
            strokeLinecap="round"
            className={animate ? 'tp-animate-winline' : ''}
          />
        </svg>
      )}
    </div>
  );
};
