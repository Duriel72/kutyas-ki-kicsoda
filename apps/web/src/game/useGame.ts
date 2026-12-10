import { useCallback, useEffect, useState } from 'react';
import { createEngine, isGameState, type Command, type GameState } from '@kikicsoda/core';

const STORAGE_KEY = 'kikicsoda:game:v1';
export const engine = createEngine();

function load(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (isGameState(parsed)) return parsed;
  } catch {
    /* ignore broken storage */
  }
  return engine.initialState();
}

export function newSeed(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] ?? Date.now();
}

/**
 * The UI's only door to the game: it sends engine commands and gets state back.
 * State is saved after every change, so a reload or app switch keeps the board.
 */
export function useGame() {
  const [state, setState] = useState<GameState>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const dispatch = useCallback((command: Command) => {
    setState((current) => {
      const result = engine.dispatch(current, command);
      if (!result.ok) console.warn(result.error);
      return result.state;
    });
  }, []);

  return { state, dispatch, mode: engine.modeOf(state) };
}
