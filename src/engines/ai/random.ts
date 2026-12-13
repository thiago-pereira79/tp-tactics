import type { BoardState } from '@/src/domain/types';
import { getAvailableMoves } from '@/src/engines/game/ticTacToe';

export type RandomSource = () => number;

export const defaultRandomSource: RandomSource = () => Math.random();

/**
 * Deterministic Mulberry32 PRNG for reproducible tests and simulations.
 */
export function createSeededRandom(seed: number): RandomSource {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickRandomMove(
  board: BoardState,
  rng: RandomSource = defaultRandomSource
): number {
  const available = getAvailableMoves(board);
  if (available.length === 0) {
    throw new Error('No available moves on the board.');
  }
  const index = Math.floor(rng() * available.length) % available.length;
  return available[index];
}
