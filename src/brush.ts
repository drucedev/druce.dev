import { css, mix, type Color, type Light } from "./color";

export type Brush = ReturnType<typeof createBrush>;

/** Paints daylight colours as they look under `light`, faded into the air by `far` (0 near, 1 lost). */
export function createBrush(ctx: CanvasRenderingContext2D, light: Light) {
  const { width, height } = ctx.canvas;
  const air = mix([46, 61, 78], [206, 214, 212], light.daylight);
  const dimming = mix([0.2, 0.25, 0.34], [1, 1, 1], light.daylight);
  const shade = (color: Color, far: number, alpha = 1) =>
    css(mix(color.map((value, i) => value * dimming[i]!), air, far), alpha);
  return {
    ctx,
    light,
    width,
    height,
    shade,
    rect(color: Color, far: number, x: number, y: number, w: number, h: number) {
      ctx.fillStyle = shade(color, far);
      ctx.fillRect(x, y, w, h);
    },
    /** Haze that thickens downwards around `y`. */
    mist(y: number, alpha: number) {
      const top = y - height * 0.09;
      const gradient = ctx.createLinearGradient(0, top, 0, y + height * 0.05);
      gradient.addColorStop(0, css(air, 0));
      gradient.addColorStop(1, css(air, alpha));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, top, width, height);
    },
  };
}
