import type { Brush } from "./brush";
import { mix, scale } from "./color";
import type { random } from "./random";
import { foliage, season } from "./season";

const ROWS = [
  { far: 0.42, size: 0.8 },
  { far: 0.2, size: 1 },
  { far: 0.02, size: 1.25 },
];
const TURF = { winter: [112, 116, 116], spring: [58, 74, 40], summer: [58, 74, 40], autumn: [104, 84, 44] }[season];

/** Rows of lindens along the bottom of the screen, nearest last. */
export function paintLindens(brush: Brush, r: ReturnType<typeof random>) {
  const { ctx, width, height, shade, mist } = brush;
  const unit = Math.max(1, Math.min(width * 1.3, height) * 0.0125);
  ROWS.forEach(({ far, size }, row) => {
    // Grass and shadow under the crowns, so no houses show through.
    const horizon = height * (0.93 + row * 0.022);
    const ground = ctx.createLinearGradient(0, horizon, 0, horizon + height * 0.035);
    ground.addColorStop(0, shade(TURF, far, 0));
    ground.addColorStop(1, shade(TURF, far));
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizon, width, height);
    for (let x = -unit * 4; x < width + unit * 6; x += unit * size * (4 + r() * 4.6)) {
      const radius = unit * size * (3 + r() * 2.2);
      const y = height * (0.93 + row * 0.032) - r() * unit * 1.6;
      if (season === "winter") {
        ctx.strokeStyle = shade([74, 66, 58], far);
        const root = height * (0.965 + row * 0.03);
        paintLimb(ctx, r, x, root, -Math.PI / 2 + (r() - 0.5) * 0.1, radius * 0.46, unit * size * 0.24, unit * 0.42);
      } else paintCrown(brush, r, x, y, radius, unit, far);
    }
    if (row < ROWS.length - 1) mist(height * (0.965 + row * 0.03), 0.16);
  });
}

function paintLimb(
  ctx: CanvasRenderingContext2D,
  r: ReturnType<typeof random>,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  shortest: number,
) {
  const endX = x + Math.cos(angle) * length;
  const endY = y + Math.sin(angle) * length;
  ctx.lineWidth = Math.max(0.45, width);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + Math.cos(angle - 0.2) * length * 0.5, y + Math.sin(angle - 0.2) * length * 0.5, endX, endY);
  ctx.stroke();
  if (length < shortest) return;
  const forks = r() < 0.35 ? 2 : 3;
  for (let i = 0; i < forks; i++) {
    const spread = (i - (forks - 1) / 2) * (0.42 + r() * 0.24);
    paintLimb(ctx, r, endX, endY, angle * 0.93 - 0.11 + spread, length * (0.6 + r() * 0.26), width * 0.62, shortest);
  }
}

/** An irregular crown: a dark core, then lobes of small dabs that catch the light. */
function paintCrown(
  { ctx, light, shade }: Brush,
  r: ReturnType<typeof random>,
  x: number,
  y: number,
  radius: number,
  unit: number,
  far: number,
) {
  const tint = scale(mix(foliage[Math.floor(r() * foliage.length)]!, foliage[0]!, 0.5), 0.86 + r() * 0.24);
  const shades = Array.from({ length: 16 }, (_, i) => shade(scale(tint, 0.42 + i * 0.078), far));
  const lobes = Array.from({ length: 22 }, () => {
    const angle = r() * 2 * Math.PI;
    const distance = Math.sqrt(r()) * 0.86;
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance * 0.92, size: 0.17 + r() * 0.2, dabs: 75 };
  }).sort((a, b) => b.y - a.y);
  const core = { x: 0, y: 0.25, size: 0.82, dabs: 260 };
  for (const lobe of [core, ...lobes]) {
    // One fill per shade: filling each dab separately makes repaints several times slower.
    const dabs = shades.map(() => new Path2D());
    for (let i = 0; i < lobe.dabs; i++) {
      const angle = r() * 2 * Math.PI;
      const distance = Math.sqrt(r());
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const lit =
        lobe === core ? 0.42 : 0.78 - dy * 0.3 + light.direction * dx * 0.22 - lobe.y * 0.26 + (r() - 0.5) * 0.5;
      const path = dabs[Math.max(0, Math.min(15, Math.round(lit * 10)))]!;
      const cx = x + (lobe.x + dx * lobe.size) * radius;
      const cy = y + (lobe.y + dy * lobe.size) * radius;
      const length = unit * (0.07 + r() * 0.13);
      const tilt = r() * Math.PI;
      path.moveTo(cx + Math.cos(tilt) * length, cy + Math.sin(tilt) * length);
      path.ellipse(cx, cy, length, unit * (0.05 + r() * 0.07), tilt, 0, 2 * Math.PI);
    }
    dabs.forEach((path, i) => {
      ctx.fillStyle = shades[i]!;
      ctx.fill(path);
    });
  }
}
