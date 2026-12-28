/** One step of mulberry32: returns the next generator state and a number in [0, 1). */
export function nextRandom(state: number): [state: number, value: number] {
  const next = (state + 0x6d2b79f5) | 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [next, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 0x100000000);
}

/** Fisher-Yates over the given positions of `items`; other positions stay where they are. */
export function shufflePositions<T>(items: readonly T[], positions: readonly number[], rng: number): [items: T[], rng: number] {
  const result = [...items];
  let state = rng;
  for (let i = positions.length - 1; i > 0; i -= 1) {
    const [next, value] = nextRandom(state);
    state = next;
    const a = positions[i]!;
    const b = positions[Math.floor(value * (i + 1))]!;
    [result[a], result[b]] = [result[b]!, result[a]!];
  }
  return [result, state];
}
