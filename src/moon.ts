/** Fraction of the lunar cycle: 0 new, 0.25 first quarter, 0.5 full. */
export function moonPhase(now: Date) {
  const centuries = (now.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000 / 36525;
  const { sin, PI } = Math;
  const rad = PI / 180;
  // Mean elongation and anomalies with the largest periodic terms (Meeus, ch. 48).
  const elongation = 297.8501921 + 445267.1114034 * centuries;
  const D = elongation * rad;
  const sunAnomaly = (357.5291092 + 35999.0502909 * centuries) * rad;
  const moonAnomaly = (134.9633964 + 477198.8675055 * centuries) * rad;
  const degrees =
    elongation +
    6.289 * sin(moonAnomaly) -
    2.1 * sin(sunAnomaly) +
    1.274 * sin(2 * D - moonAnomaly) +
    0.658 * sin(2 * D) +
    0.214 * sin(2 * moonAnomaly) +
    0.11 * sin(D);
  return (((degrees % 360) + 360) % 360) / 360;
}

/** Outline of the sunlit part of a disc of radius 101 centred on the origin. */
export function litPath(phase: number) {
  const curve = Math.cos(2 * Math.PI * phase);
  const waxing = phase < 0.5;
  const limb = waxing ? 1 : 0;
  const terminator = curve > 0 === waxing ? 0 : 1;
  return `M0-101A101 101 0 0 ${limb} 0 101A${Math.abs(curve) * 101} 101 0 0 ${terminator} 0-101Z`;
}
