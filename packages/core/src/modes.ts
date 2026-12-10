import type { GameMode } from './types';

/** Classic Guess Who: 24 random cards from the pack, secret chosen by hand or at random. */
export const classicMode: GameMode = {
  id: 'classic',
  boardSize: 24,
  shuffleBoard: true,
  secretSelection: { manual: true, random: true },
  allowEliminatingSecret: true,
};

export const defaultModes: readonly GameMode[] = [classicMode];
