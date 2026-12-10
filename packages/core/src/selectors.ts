import type { CardId, GameState } from './types';

export const isEliminated = (state: GameState, id: CardId): boolean => state.eliminated.includes(id);

/** Cards still standing, in board order. */
export const remainingCards = (state: GameState): CardId[] =>
  state.board.filter((id) => !state.eliminated.includes(id));

/** Validates an unknown value (e.g. from localStorage) as a GameState. */
export function isGameState(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') return false;
  const s = value as Record<string, unknown>;
  const strArr = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');
  return (
    s.version === 1 &&
    (s.phase === 'setup' || s.phase === 'choosingSecret' || s.phase === 'playing') &&
    strArr(s.board) &&
    strArr(s.eliminated) &&
    (s.secretId === null || typeof s.secretId === 'string') &&
    typeof s.rngState === 'number'
  );
}
