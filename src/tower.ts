import { css, mix, type Color, type Light } from "./color";

/** Top of the mast, and canvas pixels per metre of its 368. */
export function towerPlacement(w: number, h: number) {
  const scale = Math.min(h * 0.43, w * 0.37) / 368;
  return { x: w * (w / h < 1.3 ? 0.945 : 0.89), y: h * 0.94 - 368 * scale, scale };
}

/** Berlin's TV tower. */
export function paintTower(ctx: CanvasRenderingContext2D, { daylight, direction }: Light) {
  const { x, y, scale } = towerPlacement(ctx.canvas.width, ctx.canvas.height);
  const blend = (night: Color, day: Color) => css(mix(night, day, daylight));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  function shape(color: string | CanvasGradient, d: string) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  }
  const shade = ctx.createLinearGradient(-7, 0, 7, 0);
  const rim = 0.5 + direction * 0.42;
  shade.addColorStop(0, blend([48, 62, 80], [60, 73, 82]));
  shade.addColorStop(rim, blend([100, 117, 132], [202, 202, 192]));
  shade.addColorStop(1, blend([48, 62, 80], [60, 73, 82]));
  shape(shade, "M-4 108H4L6 287Q7 333 14 368H-14Q-7 333-6 287Z");
  shape(shade, "M-1 0H1L3 108H-3Z");
  shape("#964e45", "M-1 0H1V20H-1ZM-2 34H2V48H-2ZM-2 62H2V76H-2ZM-3 90H3V104H-3Z");
  shape("#45515a", "M-5 105H5V123H-5ZM-8 124H8V132H-8ZM-7 173H7V181H-7Z");
  shape(blend([122, 141, 158], [222, 220, 207]), "M-6 106H5V108H-6ZM-9 124H8V126H-9ZM-8 175H7V177H-8Z");
  const glintX = direction * 16;
  const glintY = 136 + 6 * direction ** 2;
  const metal = ctx.createRadialGradient(glintX, glintY, 0, glintX * 0.6, 144, 31);
  metal.addColorStop(0, blend([184, 201, 218], [255, 250, 234]));
  metal.addColorStop(0.3, blend([128, 146, 164], [172, 183, 189]));
  metal.addColorStop(0.65, blend([92, 109, 128], [94, 110, 125]));
  metal.addColorStop(1, blend([68, 84, 102], [38, 52, 66]));
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 152, 22, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = metal;
  ctx.fillRect(-22, 130, 44, 44);
  for (let y = 130; y < 174; y += 4)
    for (let x = -24; x < 24; x += 6) shape("#18253828", "M" + (x + (y % 8 ? 0 : 3)) + " " + y + "l3 4h-6Z");
  shape(blend([30, 42, 57], [24, 36, 49]), "M-23 147Q0 150 23 147V158Q0 161-23 158Z");
  const glass = blend([198, 163, 122], [110, 134, 151]);
  const reflection = blend([249, 218, 172], [216, 222, 219]);
  for (let x = -21; x <= 21; x += 4) {
    ctx.fillStyle = Math.abs(x - glintX) < 9 ? reflection : glass;
    ctx.fillRect(x, 151 - (x * x) / 300, 2.4, 5);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(glintX, glintY);
  ctx.shadowColor = blend([181, 201, 220], [255, 243, 217]);
  ctx.shadowBlur = 6 * scale;
  ctx.globalAlpha = 0.2 + daylight * 0.3;
  shape(blend([235, 230, 215], [255, 242, 198]), "M0 -9L1 -1L8 0L1 1L0 9L-1 1L-8 0L-1 -1Z");
  ctx.restore();
  ctx.shadowColor = "#ff4d25";
  ctx.fillStyle = "#d76250";
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
