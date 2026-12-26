/** Deterministic FNV-1a 32-bit string hash for seed strings. */
export function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export type SeededRng = {
  /** Uniform float in [0, 1). */
  next: () => number;
  /** Integer in [min, max] inclusive. */
  int: (min: number, max: number) => number;
  /** Choose one element deterministically from a non-empty array. */
  pick: <T>(items: readonly T[]) => T;
  /** Return a deterministically shuffled copy of an array. */
  shuffle: <T>(items: readonly T[]) => T[];
  /** Boolean with probability p (default 0.5). */
  bool: (p?: number) => boolean;
};

/** Mulberry32 deterministic PRNG seeded from a string or integer. */
export function createRng(seed: string | number): SeededRng {
  let state = typeof seed === 'number' ? seed >>> 0 : fnv1a32(seed);
  if (state === 0) state = 0x6d2b79f5;

  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number): number => {
    if (max < min) throw new Error(`Invalid randInt range: [${min}, ${max}]`);
    return min + Math.floor(next() * (max - min + 1));
  };

  const pick = <T,>(items: readonly T[]): T => {
    if (items.length === 0) throw new Error('Cannot pick from empty array');
    return items[int(0, items.length - 1)];
  };

  const shuffle = <T,>(items: readonly T[]): T[] => {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  };

  const bool = (p = 0.5): boolean => next() < p;

  return { next, int, pick, shuffle, bool };
}
