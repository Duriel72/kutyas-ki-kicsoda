import { describe, expect, it } from 'vitest';
import { createEngine, initialState, isGameState, remainingCards, shuffle, type GameMode, type GameState } from '../src';

// Sample data: 30 fake card ids.
const pool = Array.from({ length: 30 }, (_, i) => `card-${i + 1}`);
const engine = createEngine();

function started(seed = 42): GameState {
  const r = engine.dispatch(initialState(), { type: 'startGame', packId: 'sample', cardIds: pool, seed });
  if (!r.ok) throw new Error(r.error.message);
  return r.state;
}

function must(r: ReturnType<typeof engine.dispatch>): GameState {
  if (!r.ok) throw new Error(r.error.message);
  return r.state;
}

describe('startGame', () => {
  it('builds a 24-card board in classic mode', () => {
    const s = started();
    expect(s.phase).toBe('choosingSecret');
    expect(s.board).toHaveLength(24);
    expect(new Set(s.board).size).toBe(24);
    s.board.forEach((id) => expect(pool).toContain(id));
    expect(s.modeId).toBe('classic');
    expect(s.packId).toBe('sample');
  });

  it('keeps pack order in classic mode, so two phones show the same board', () => {
    expect(started(7).board).toEqual(pool.slice(0, 24));
    expect(started(8).board).toEqual(started(7).board);
  });

  it('a shuffling mode is deterministic per seed', () => {
    const e = createEngine({
      modes: [{ id: 'shuffled', boardSize: 12, shuffleBoard: true, secretSelection: { manual: true, random: true }, allowEliminatingSecret: true }],
    });
    const board = (seed: number) => must(e.dispatch(initialState(), { type: 'startGame', packId: 'x', cardIds: pool, seed })).board;
    expect(board(7)).toHaveLength(12);
    expect(board(7)).toEqual(board(7));
    expect(board(7)).not.toEqual(board(8));
  });

  it('rejects a pool that is too small', () => {
    const r = engine.dispatch(initialState(), { type: 'startGame', packId: 'x', cardIds: pool.slice(0, 10) });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('NOT_ENOUGH_CARDS');
  });

  it('rejects duplicate ids and unknown modes', () => {
    const dup = engine.dispatch(initialState(), { type: 'startGame', packId: 'x', cardIds: [...pool, 'card-1'] });
    expect(!dup.ok && dup.error.code).toBe('DUPLICATE_CARD');
    const mode = engine.dispatch(initialState(), { type: 'startGame', packId: 'x', cardIds: pool, modeId: 'nope' });
    expect(!mode.ok && mode.error.code).toBe('UNKNOWN_MODE');
  });

  it('does not mutate the input state or the pool', () => {
    const s0 = initialState();
    const copy = [...pool];
    engine.dispatch(s0, { type: 'startGame', packId: 'x', cardIds: pool, seed: 3 });
    expect(s0).toEqual(initialState());
    expect(pool).toEqual(copy);
  });
});

describe('secret selection', () => {
  it('chooseSecret picks a board card and starts play', () => {
    const s = started();
    const id = s.board[5]!;
    const next = must(engine.dispatch(s, { type: 'chooseSecret', cardId: id }));
    expect(next.secretId).toBe(id);
    expect(next.phase).toBe('playing');
  });

  it('chooseSecret rejects a card not on the board', () => {
    const s = started();
    const off = pool.find((id) => !s.board.includes(id))!;
    const r = engine.dispatch(s, { type: 'chooseSecret', cardId: off });
    expect(!r.ok && r.error.code).toBe('UNKNOWN_CARD');
  });

  it('randomSecret picks a board card deterministically', () => {
    const a = must(engine.dispatch(started(9), { type: 'randomSecret' }));
    const b = must(engine.dispatch(started(9), { type: 'randomSecret' }));
    expect(a.secretId).toBe(b.secretId);
    expect(a.board).toContain(a.secretId);
    expect(a.phase).toBe('playing');
  });

  it('random secrets are spread over the board', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const s = must(engine.dispatch(started(seed), { type: 'randomSecret' }));
      seen.add(s.secretId!);
    }
    expect(seen.size).toBeGreaterThan(20);
  });

  it('secret cannot be chosen in setup or twice', () => {
    expect(engine.dispatch(initialState(), { type: 'randomSecret' }).ok).toBe(false);
    const playing = must(engine.dispatch(started(), { type: 'randomSecret' }));
    const r = engine.dispatch(playing, { type: 'chooseSecret', cardId: playing.board[0]! });
    expect(!r.ok && r.error.code).toBe('WRONG_PHASE');
  });
});

describe('toggleCard', () => {
  const playing = () => must(engine.dispatch(started(), { type: 'chooseSecret', cardId: started().board[0]! }));

  it('flips a card down and up again', () => {
    const s = playing();
    const id = s.board[3]!;
    const down = must(engine.dispatch(s, { type: 'toggleCard', cardId: id }));
    expect(down.eliminated).toEqual([id]);
    expect(remainingCards(down)).toHaveLength(23);
    const up = must(engine.dispatch(down, { type: 'toggleCard', cardId: id }));
    expect(up.eliminated).toEqual([]);
  });

  it('rejects flipping before the secret is chosen or unknown cards', () => {
    const r1 = engine.dispatch(started(), { type: 'toggleCard', cardId: started().board[0]! });
    expect(!r1.ok && r1.error.code).toBe('WRONG_PHASE');
    const r2 = engine.dispatch(playing(), { type: 'toggleCard', cardId: 'nope' });
    expect(!r2.ok && r2.error.code).toBe('UNKNOWN_CARD');
  });

  it('respects allowEliminatingSecret = false in a custom mode', () => {
    const strict: GameMode = {
      id: 'strict',
      boardSize: 'all',
      shuffleBoard: false,
      secretSelection: { manual: true, random: false },
      allowEliminatingSecret: false,
    };
    const e = createEngine({ modes: [strict] });
    const s0 = must(e.dispatch(initialState(), { type: 'startGame', packId: 'x', cardIds: pool.slice(0, 6) }));
    expect(s0.board).toEqual(pool.slice(0, 6));
    expect(e.dispatch(s0, { type: 'randomSecret' }).ok).toBe(false);
    const s1 = must(e.dispatch(s0, { type: 'chooseSecret', cardId: 'card-2' }));
    const r = e.dispatch(s1, { type: 'toggleCard', cardId: 'card-2' });
    expect(!r.ok && r.error.code).toBe('NOT_ALLOWED');
    expect(e.dispatch(s1, { type: 'toggleCard', cardId: 'card-3' }).ok).toBe(true);
  });
});

describe('reset and serialization', () => {
  it('reset returns to setup', () => {
    const s = must(engine.dispatch(started(), { type: 'randomSecret' }));
    expect(must(engine.dispatch(s, { type: 'reset' }))).toEqual(initialState());
  });

  it('state survives a JSON round trip and keeps working', () => {
    let s = must(engine.dispatch(started(), { type: 'randomSecret' }));
    s = must(engine.dispatch(s, { type: 'toggleCard', cardId: s.board[1]! }));
    const restored: unknown = JSON.parse(JSON.stringify(s));
    expect(isGameState(restored)).toBe(true);
    expect(restored).toEqual(s);
    const again = must(engine.dispatch(restored as GameState, { type: 'toggleCard', cardId: s.board[2]! }));
    expect(again.eliminated).toHaveLength(2);
  });

  it('isGameState rejects garbage', () => {
    expect(isGameState(null)).toBe(false);
    expect(isGameState({ version: 2 })).toBe(false);
  });

  it('unknown commands fail cleanly', () => {
    const r = engine.dispatch(initialState(), { type: 'explode' } as never);
    expect(!r.ok && r.error.code).toBe('UNKNOWN_COMMAND');
  });
});

describe('shuffle', () => {
  it('keeps all items', () => {
    expect(shuffle(pool, 5).items.slice().sort()).toEqual(pool.slice().sort());
  });
});
