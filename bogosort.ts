export type Rng = () => number;

export interface BogoResult {
  sorted: number[];
  shuffles: number;
  exhausted: boolean;
}

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isSorted(values: readonly number[]): boolean {
  for (let i = 1; i < values.length; i++) {
    if ((values[i - 1] as number) > (values[i] as number)) return false;
  }
  return true;
}

export function shuffleInPlace(values: number[], rng: Rng): void {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = values[i] as number;
    values[i] = values[j] as number;
    values[j] = tmp;
  }
}

export function bogosort(
  input: readonly number[],
  seed: number = Date.now(),
  maxShuffles: number = 1_000_000
): BogoResult {
  const work = input.slice();
  const rng = mulberry32(seed);
  let shuffles = 0;
  while (!isSorted(work)) {
    if (shuffles >= maxShuffles) {
      return { sorted: work, shuffles, exhausted: true };
    }
    shuffleInPlace(work, rng);
    shuffles++;
  }
  return { sorted: work, shuffles, exhausted: false };
}
