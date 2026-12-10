import type { GameMode } from './types';

/**
 * Classic Guess Who: the first 24 cards of the pack in pack order, so that two
 * phones without any sync show the very same board. Secret chosen by hand or at random.
 */
export const classicMode: GameMode = {
  id: 'classic',
  boardSize: 24,
  shuffleBoard: false,
  secretSelection: { manual: true, random: true },
  allowEliminatingSecret: true,
};

export const defaultModes: readonly GameMode[] = [classicMode];
