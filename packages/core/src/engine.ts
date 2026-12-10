import { nextInt, shuffle } from './rng';
import { defaultModes } from './modes';
import type { CardId, Command, GameError, GameMode, GameState, Result } from './types';

export interface EngineOptions {
  modes?: readonly GameMode[];
  defaultModeId?: string;
}

export interface Engine {
  readonly modes: ReadonlyMap<string, GameMode>;
  readonly defaultModeId: string;
  initialState(): GameState;
  dispatch(state: GameState, command: Command): Result;
  /** The mode of a running game, or null in setup. */
  modeOf(state: GameState): GameMode | null;
}

export function initialState(): GameState {
  return {
    version: 1,
    phase: 'setup',
    modeId: null,
    packId: null,
    board: [],
    secretId: null,
    eliminated: [],
    rngState: 0,
  };
}

const fail = (state: GameState, code: GameError['code'], message: string): Result => ({
  ok: false,
  state,
  error: { code, message },
});

export function createEngine(options: EngineOptions = {}): Engine {
  const list = options.modes ?? defaultModes;
  const modes = new Map(list.map((m) => [m.id, m] as const));
  const defaultModeId = options.defaultModeId ?? list[0]?.id ?? 'classic';

  const modeOf = (state: GameState) => (state.modeId ? (modes.get(state.modeId) ?? null) : null);

  function dispatch(state: GameState, command: Command): Result {
    switch (command.type) {
      case 'startGame': {
        const mode = modes.get(command.modeId ?? defaultModeId);
        if (!mode) return fail(state, 'UNKNOWN_MODE', `Unknown mode: ${command.modeId}`);
        if (new Set(command.cardIds).size !== command.cardIds.length)
          return fail(state, 'DUPLICATE_CARD', 'Card ids in the pool must be unique');
        const size = mode.boardSize === 'all' ? command.cardIds.length : mode.boardSize;
        if (command.cardIds.length < size || size < 2)
          return fail(state, 'NOT_ENOUGH_CARDS', `Mode ${mode.id} needs ${size} cards, pool has ${command.cardIds.length}`);
        let rngState = (command.seed ?? 1) >>> 0;
        let pool = command.cardIds.slice();
        if (mode.shuffleBoard) {
          const s = shuffle(pool, rngState);
          pool = s.items;
          rngState = s.rngState;
        }
        return {
          ok: true,
          state: {
            version: 1,
            phase: 'choosingSecret',
            modeId: mode.id,
            packId: command.packId,
            board: pool.slice(0, size),
            secretId: null,
            eliminated: [],
            rngState,
          },
        };
      }
      case 'chooseSecret': {
        const mode = modeOf(state);
        if (state.phase !== 'choosingSecret' || !mode) return fail(state, 'WRONG_PHASE', 'Secret can only be chosen after start');
        if (!mode.secretSelection.manual) return fail(state, 'NOT_ALLOWED', 'This mode does not allow choosing the secret');
        if (!state.board.includes(command.cardId)) return fail(state, 'UNKNOWN_CARD', `Card not on board: ${command.cardId}`);
        return { ok: true, state: { ...state, phase: 'playing', secretId: command.cardId } };
      }
      case 'randomSecret': {
        const mode = modeOf(state);
        if (state.phase !== 'choosingSecret' || !mode) return fail(state, 'WRONG_PHASE', 'Secret can only be chosen after start');
        if (!mode.secretSelection.random) return fail(state, 'NOT_ALLOWED', 'This mode does not allow a random secret');
        const r = nextInt(state.rngState, state.board.length);
        return {
          ok: true,
          state: { ...state, phase: 'playing', secretId: state.board[r.value] as CardId, rngState: r.rngState },
        };
      }
      case 'toggleCard': {
        const mode = modeOf(state);
        if (state.phase !== 'playing' || !mode) return fail(state, 'WRONG_PHASE', 'Cards can only be flipped while playing');
        if (!state.board.includes(command.cardId)) return fail(state, 'UNKNOWN_CARD', `Card not on board: ${command.cardId}`);
        const isDown = state.eliminated.includes(command.cardId);
        if (!isDown && command.cardId === state.secretId && !mode.allowEliminatingSecret)
          return fail(state, 'NOT_ALLOWED', 'The secret card cannot be flipped in this mode');
        const eliminated = isDown
          ? state.eliminated.filter((id) => id !== command.cardId)
          : [...state.eliminated, command.cardId];
        return { ok: true, state: { ...state, eliminated } };
      }
      case 'reset':
        return { ok: true, state: initialState() };
      default: {
        const unknown = command as { type?: unknown };
        return fail(state, 'UNKNOWN_COMMAND', `Unknown command: ${String(unknown.type)}`);
      }
    }
  }

  return { modes, defaultModeId, initialState, dispatch, modeOf };
}
