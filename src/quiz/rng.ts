/** Le hasard du quiz : `Math.random` dans l'app, un générateur à graine dans les tests. */
export type Rng = () => number;

/** Générateur déterministe (mulberry32) : la même graine rend la même suite. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mélange de Fisher-Yates : rend une copie, toutes les permutations ont la même chance. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Un indice entre 0 et `size - 1`. */
export function randomIndex(size: number, rng: Rng): number {
  return Math.min(size - 1, Math.floor(rng() * size));
}
