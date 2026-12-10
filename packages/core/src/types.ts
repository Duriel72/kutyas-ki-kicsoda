export type CardId = string;

/**
 * A game mode is pure configuration. New modes are added by registering a new
 * GameMode object; the UI only reads the flags and never hard-codes rules.
 */
export interface GameMode {
  id: string;
  /** Number of cards on the board, or "all" to use the whole pool. */
  boardSize: number | 'all';
  /** Shuffle the pool before picking the board. */
  shuffleBoard: boolean;
  /** Which ways of picking the secret card are allowed. */
  secretSelection: { manual: boolean; random: boolean };
  /** May the player flip down (eliminate) the card that is their own secret? */
  allowEliminatingSecret: boolean;
}

export type Phase = 'setup' | 'choosingSecret' | 'playing';

/** Plain JSON object: safe to store in localStorage and restore later. */
export interface GameState {
  version: 1;
  phase: Phase;
  modeId: string | null;
  packId: string | null;
  board: CardId[];
  secretId: CardId | null;
  eliminated: CardId[];
  rngState: number;
}

export type Command =
  | { type: 'startGame'; packId: string; cardIds: readonly CardId[]; modeId?: string; seed?: number }
  | { type: 'chooseSecret'; cardId: CardId }
  | { type: 'randomSecret' }
  | { type: 'toggleCard'; cardId: CardId }
  | { type: 'reset' };

export type ErrorCode =
  | 'UNKNOWN_MODE'
  | 'NOT_ENOUGH_CARDS'
  | 'DUPLICATE_CARD'
  | 'WRONG_PHASE'
  | 'UNKNOWN_CARD'
  | 'NOT_ALLOWED'
  | 'UNKNOWN_COMMAND';

export interface GameError {
  code: ErrorCode;
  message: string;
}

export type Result = { ok: true; state: GameState } | { ok: false; error: GameError; state: GameState };
