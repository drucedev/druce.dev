import type { Brush } from "./brush";
import { scale } from "./color";
import type { random } from "./random";

const WALLS = [[196, 184, 160], [178, 162, 138], [206, 198, 182], [168, 150, 132], [186, 170, 150], [158, 152, 146], [190, 160, 128]];
const ROOFS = [[122, 74, 58], [104, 68, 56], [86, 84, 86], [98, 90, 86], [132, 84, 64]];
const DARK_GLASS = [62, 72, 82];

/** A terrace of Berlin apartment houses across the screen. `floor` is the height of one storey. */
export function paintTerrace(brush: Brush, r: ReturnType<typeof random>, base: number, floor: number, far: number) {
  for (let x = -floor * 2; x < brush.width; ) {
    const width = floor * (3.2 + r() * 5.5);
    paintHouse(brush, r, { x, base, width, storeys: 4 + Math.floor(r() * 2.4), floor, far });
    x += width;
  }
}

interface House {
  x: number;
  base: number;
  width: number;
  storeys: number;
  floor: number;
  far: number;
}

function paintHouse(brush: Brush, r: ReturnType<typeof random>, { x, base, width, storeys, floor, far }: House) {
  const { ctx, light, shade, rect } = brush;
  const wall = scale(WALLS[Math.floor(r() * WALLS.length)]!, 0.84 + r() * 0.2);
  const roof = ROOFS[Math.floor(r() * ROOFS.length)]!;
  const flat = r() < 0.25;
  const top = base - storeys * floor;
  const pitch = flat ? 0 : floor * (0.9 + r() * 0.7);
  const line = floor * 0.1;
  const drop = brush.height - top;

  if (flat) rect([120, 118, 116], far, x, top - floor * 0.18, width, floor * 0.2);
  else {
    const lean = floor * (0.3 + r() * 0.5);
    ctx.fillStyle = shade(roof, far);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + lean, top - pitch);
    ctx.lineTo(x + width - lean, top - pitch);
    ctx.lineTo(x + width, top);
    ctx.fill();
    rect(scale(roof, 1.25), far, x + lean, top - pitch, width - lean * 2, line);
    for (let dormer = x + lean + floor * 0.5; dormer < x + width - lean - floor * 0.6; dormer += floor * 1.3) {
      if (r() > 0.55) continue;
      rect([170, 164, 152], far, dormer, top - pitch * 0.62, floor * 0.42, pitch * 0.5);
      rect(DARK_GLASS, far, dormer + floor * 0.09, top - pitch * 0.52, floor * 0.24, pitch * 0.32);
    }
  }
  for (let i = 0; i < 2; i++) {
    if (r() > 0.6) continue;
    const chimney = x + width * (0.15 + r() * 0.7);
    rect([126, 86, 70], far, chimney, top - pitch - floor * 0.45, floor * 0.36, floor * 0.7);
    rect([70, 60, 56], far, chimney - line / 2, top - pitch - floor * 0.45, floor * 0.36 + line, line);
  }

  const facade = ctx.createLinearGradient(x, top, x + width * 0.3, base);
  facade.addColorStop(0, shade(scale(wall, 1.06), far));
  facade.addColorStop(1, shade(scale(wall, 0.82), far));
  ctx.fillStyle = facade;
  ctx.fillRect(x, top, width + 0.5, drop);
  // The end of the house away from the light is in shade.
  const side = Math.min(width * 0.2, floor * 0.9);
  const litFromRight = light.direction >= 0;
  rect(scale(wall, 0.6), far, litFromRight ? x : x + width - side, top, side, drop);
  rect(scale(wall, 1.2), far, x, top, width, line);
  rect(scale(wall, 0.86), far, x, top + floor * 1.08, width, line * 0.7);

  const bay = floor * (0.62 + r() * 0.16);
  const glass = shade(DARK_GLASS, far);
  const reflection = shade([150, 170, 184], far);
  const bays = Math.floor((width - side - bay) / bay);
  const left = x + (litFromRight ? side : 0) + (width - side - bays * bay - bay * 0.4) / 2;
  for (let storey = 0; storey < storeys + 2; storey++) {
    for (let i = 0; i <= bays; i++) {
      const window = [left + i * bay, top + floor * (storey + 0.28), bay * 0.4, floor * 0.5] as const;
      ctx.fillStyle = r() < 0.12 ? reflection : glass;
      ctx.fillRect(...window);
      const lamp = r();
      if (lamp > 0.17) continue;
      ctx.globalAlpha = (1 - light.daylight) * (0.45 + lamp * 3) * (1 - far * 0.6);
      ctx.fillStyle = lamp < 0.04 ? "#dfe4e2" : lamp < 0.1 ? "#ffcf8e" : "#f2ae62";
      ctx.fillRect(...window);
      ctx.globalAlpha = 1;
    }
  }
}

/** Berlin Cathedral. `metre` is the size of one metre on the canvas. */
export function paintCathedral({ ctx, light, shade, rect }: Brush, x: number, base: number, metre: number, far: number) {
  const STONE = [164, 156, 140];
  const COPPER = [104, 142, 128];
  const GLASS = [68, 72, 77];
  const GOLD = [190, 160, 90];
  // Offsets are metres from the centre of the ground line.
  const block = (color: number[], left: number, top: number, width: number, height: number) =>
    rect(color, far, x + left * metre, base - top * metre, width * metre, height * metre);
  function dome(centre: number, bottom: number, radius: number, height: number) {
    const cx = x + centre * metre;
    const cy = base - bottom * metre;
    const a = radius * metre;
    const sheen = ctx.createLinearGradient(cx - a, 0, cx + a, 0);
    sheen.addColorStop(0, shade(scale(COPPER, 0.62), far));
    sheen.addColorStop(0.5 + light.direction * 0.3, shade(scale(COPPER, 1.22), far));
    sheen.addColorStop(1, shade(scale(COPPER, 0.62), far));
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.ellipse(cx, cy, a, height * metre, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = shade(scale(COPPER, 0.55), far);
    ctx.lineWidth = 0.5 * metre;
    for (const rib of [0.2, 0.6]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, a * rib, height * metre, 0, Math.PI, 0);
      ctx.stroke();
    }
  }

  block(STONE, -50, 32, 100, 60);
  block(scale(STONE, 1.2), -51, 33, 102, 2);
  for (let window = -46.6; window < 45; window += 9) block(GLASS, window, 26, 3.2, 14);
  block(scale(STONE, 0.92), -19, 52, 38, 20);
  for (let window = -17; window < 16; window += 5.3) block(GLASS, window, 49, 2, 12);
  dome(0, 52, 19, 25);
  block(STONE, -3, 86, 6, 10);
  dome(0, 86, 3.6, 5);
  block(GOLD, -0.5, 99, 1, 9);
  block(GOLD, -2, 97, 4, 1);
  for (const corner of [-40, 40]) {
    block(STONE, corner - 7, 50, 14, 20);
    block(GLASS, corner - 1.5, 47, 3, 11);
    dome(corner, 50, 7, 11);
    block(STONE, corner - 1, 66, 2, 6);
  }
}
