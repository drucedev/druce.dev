import { sizeCanvas } from "./canvas";
import { css, mix, scale, type Color, type Light } from "./color";
import { drawLeaf } from "./leaf";
import { random } from "./random";
import { foliage, season } from "./season";

/** A leaf on the bough, in CSS pixels, that can let go and fall. */
export interface Perch {
  x: number;
  y: number;
  size: number;
  angle: number;
  twist: number;
  folds: string[];
}

interface Limb {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
}

interface Bud {
  x: number;
  y: number;
  angle: number;
  /** How far along its twig the bud sits, 0..1. */
  along: number;
}

export const front = document.querySelector<HTMLCanvasElement>(".front")!;
const back = document.querySelector<HTMLCanvasElement>(".back")!;
const heading = document.querySelector("h1")!;
const HAZE = [168, 188, 190];

/** Paint both boughs and return the leaves that may fall. */
export function paintBoughs({ daylight }: Light) {
  paintBough(back, daylight, 31, 0.4, [
    { x: -30, y: -8, angle: 0.16, length: 400, width: 7 },
    { x: 150, y: -30, angle: 0.42, length: 250, width: 5 },
  ]);
  return paintBough(front, daylight, 12, 0, [
    { x: -40, y: 34, angle: 0.02, length: 560, width: 13 },
    { x: -30, y: 70, angle: 0.3, length: 230, width: 7 },
  ]);
}

function paintBough(canvas: HTMLCanvasElement, daylight: number, seed: number, haze: number, limbs: Limb[]) {
  const ctx = canvas.getContext("2d")!;
  const dpr = sizeCanvas(canvas);
  const r = random(seed);
  // Fill the space above the name without touching it.
  const unit = Math.min(heading.getBoundingClientRect().top / 345, innerWidth / 1500) * dpr;
  const buds: Bud[] = [];
  const perches: Perch[] = [];

  function lit(color: Color) {
    const day = mix(color, HAZE, haze);
    return css(mix(day.map((value, i) => value * [0.17, 0.25, 0.42][i]! + [5, 9, 15][i]!), day, daylight));
  }

  function wood(points: [x: number, y: number, width: number][]) {
    // A dark stroke, then a thin highlight along its upper side.
    for (const [offset, thickness, night, day] of [
      [0, 1, [46, 50, 56], [58, 49, 41]],
      [-0.22, 0.35, [74, 80, 88], [126, 112, 94]],
    ] as const) {
      ctx.strokeStyle = css(mix([...night], [...day], daylight));
      points.slice(1).forEach(([x, y, width], i) => {
        const [fromX, fromY, fromWidth] = points[i]!;
        ctx.lineWidth = Math.max(0.6 * dpr, width * thickness * unit);
        ctx.beginPath();
        ctx.moveTo(fromX * unit, (fromY + fromWidth * offset) * unit);
        ctx.lineTo(x * unit, (y + width * offset) * unit);
        ctx.stroke();
      });
    }
  }

  function grow({ x, y, angle, length, width }: Limb, depth: number) {
    const steps = Math.max(5, Math.round(length / 13));
    const points: [number, number, number][] = [[x, y, width]];
    const wander = r() * 6;
    let side = r() < 0.5 ? 1 : -1;
    for (let i = 1; i <= steps; i++) {
      const along = i / steps;
      // Twigs zigzag at each bud and sag as they get thinner.
      angle += Math.sin(i * 0.8 + wander) * 0.05 + side * 0.05 + (1.25 - angle) * 0.018 * (3 - depth);
      x += (Math.cos(angle) * length) / steps;
      y += (Math.sin(angle) * length) / steps;
      points.push([x, y, width * (1 - 0.72 * along)]);
      if (depth && along > 0.12 && i % 2 === 0) {
        const twig = length * (depth > 1 ? 0.3 : 0.42) * (1.1 - 0.6 * along) * (0.75 + r() * 0.5);
        grow(
          { x, y, angle: angle + side * (0.5 + r() * 0.35), length: twig, width: width * 0.42 * (1 - 0.4 * along) },
          depth - 1,
        );
        side = -side;
      } else if (depth < 2 && along > 0.15) {
        buds.push({ x, y, angle: angle + side * (0.55 + r() * 0.5), along });
        side = -side;
      }
    }
    if (depth < 2) buds.push({ x, y, angle, along: 1 });
    wood(points);
  }

  ctx.lineCap = "round";
  for (const limb of limbs) grow(limb, 2);
  if (season === "winter") return perches;

  const layered = buds.map(bud => ({ ...bud, layer: bud.y + r() * 60 })).sort((a, b) => a.layer - b.layer);
  layered.forEach(({ x, y, angle: twig, along }, i) => {
    if (season === "autumn" && r() < 0.22) return;
    const size = (season === "spring" ? 21 : 29) * (1.1 - 0.35 * along) * (0.75 + r() * 0.5) * unit;
    const angle = twig + (1.5 - twig) * (0.35 + r() * 0.4) + Math.PI / 2;
    const twist = (r() < 0.3 ? 0.2 + r() * 0.35 : 0.6 + r() * 0.4) * (r() < 0.5 ? -1 : 1);
    const lean = (r() - 0.5) * 0.35;
    const cos = Math.cos(angle) * size;
    const sin = Math.sin(angle) * size;
    ctx.setTransform(cos * twist, sin * twist, cos * lean - sin, cos + sin * lean, x * unit, y * unit);

    const brightness = 0.5 + (i / layered.length) * 0.3 + r() * 0.42;
    const glow = r() < 0.18 ? [38, 40, 4] : [0, 0, 0];
    const color = foliage[Math.floor(r() * foliage.length)]!.map((v, j) => Math.min(238, v * brightness + glow[j]!));
    const folds = [1.22, 1, 0.72, 0.95].map(shade => lit(scale(color, shade)));
    // Shaded leaves would look black against the open sky, so they stay put.
    if (brightness + glow[0]! / 127 > 0.98)
      perches.push({ x: (x * unit) / dpr, y: (y * unit) / dpr, size: size / dpr, angle, twist, folds });
    ctx.shadowColor = `rgb(8 18 12/${0.42 * (1 - haze)})`;
    ctx.shadowBlur = 5 * unit;
    ctx.shadowOffsetX = -1.5 * unit;
    ctx.shadowOffsetY = 3 * unit;
    drawLeaf(ctx, folds, daylight);
  });
  return perches;
}
