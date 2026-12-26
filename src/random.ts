/** Repeatable numbers in 0..1, so every repaint draws the same scene. */
export function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
