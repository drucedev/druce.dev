import type { Color } from "./color";

type Season = "winter" | "spring" | "summer" | "autumn";

// Berlin's lindens are bare until April and turn in October.
export function currentSeason(): Season {
  const month = new Date().getUTCMonth();
  return month === 11 || month < 3 ? "winter" : month < 5 ? "spring" : month < 9 ? "summer" : "autumn";
}
export const season = currentSeason();

const FOLIAGE: Record<Season, Color[]> = {
  winter: [],
  spring: [[126, 158, 62], [150, 178, 78], [108, 146, 58]],
  summer: [[62, 96, 40], [84, 116, 48], [104, 134, 56], [50, 82, 38]],
  autumn: [[186, 132, 44], [206, 160, 62], [150, 96, 40], [132, 124, 54], [172, 110, 38]],
};
export const foliage = FOLIAGE[season];
