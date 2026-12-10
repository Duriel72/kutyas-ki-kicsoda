/**
 * Small, deterministic, serializable PRNG (mulberry32).
 * The engine keeps the RNG state inside GameState, so every command stays a
 * pure function and a saved game can be resumed exactly.
 */
export function nextRandom(rngState: number): { value: number; rngState: number } {
  let t = (rngState + 0x6d2b79f5) >>> 0;
  const next = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, rngState: next };
}

/** Random integer in [0, max). */
export function nextInt(rngState: number, max: number): { value: number; rngState: number } {
  const r = nextRandom(rngState);
  return { value: Math.floor(r.value * max), rngState: r.rngState };
}

/** Fisher–Yates shuffle that returns a new array and the advanced RNG state. */
export function shuffle<T>(items: readonly T[], rngState: number): { items: T[]; rngState: number } {
  const out = items.slice();
  let s = rngState;
  for (let i = out.length - 1; i > 0; i--) {
    const r = nextInt(s, i + 1);
    s = r.rngState;
    const j = r.value;
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return { items: out, rngState: s };
}
