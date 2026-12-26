export type Color = number[];

/** What the scene is lit by: daylight 0..1, and the light's bearing on the tower, -1 left to 1 right. */
export interface Light {
  daylight: number;
  direction: number;
}

export const mix = (from: Color, to: Color, amount: number) => from.map((value, i) => value + amount * (to[i]! - value));
export const scale = (color: Color, amount: number) => color.map(value => value * amount);
export const css = (color: Color, alpha = 1) => `rgb(${color.map(Math.round).join(" ")}/${alpha})`;
