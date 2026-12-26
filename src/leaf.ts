// Heart-curve units: tip at TIP, petiole end at y = 16; LEN maps the leaf to length 1.
const TIP = -6 - 11 * 1.3;
const LEN = 16 - TIP;

/** Linden outline plus petiole. Origin at the petiole end, tip at (0, -1). */
function lindenOutline(): Path2D {
  const path = new Path2D();
  const steps = 90;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    let x = 16 * Math.sin(t) ** 3;
    let y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    // Narrow and draw out the tip.
    if (y < -6) {
      x *= 1 - ((-6 - y) / 11) * 0.55;
      y = -6 + (y + 6) * 1.3;
    }
    if (x > 0 && y > 0) y *= 1.1;
    const tooth = i % 2 ? 0.45 / Math.hypot(x, y + 3) : 0;
    x += x * tooth;
    y += (y + 3) * tooth;
    path.lineTo(x / LEN, (y - 16) / LEN);
  }
  path.closePath();
  path.moveTo(0.012, 0);
  path.lineTo(0.012, -11 / LEN);
  path.lineTo(-0.012, -11 / LEN);
  path.lineTo(-0.012, 0);
  return path;
}

function lindenVeins(): Path2D {
  const path = new Path2D();
  path.moveTo(0, -11 / LEN);
  path.lineTo(0, -0.97);
  for (const [y, w] of [[-12, 0.3], [-17, 0.27], [-22, 0.16]] as const) {
    for (const side of [-1, 1]) {
      path.moveTo(0, y / LEN);
      path.quadraticCurveTo(side * w * 0.5, (y - 3) / LEN, side * w, (y - 7) / LEN);
    }
  }
  return path;
}

const LEAF = lindenOutline();
const VEINS = lindenVeins();

/** Paint a leaf of length 1 at the origin of the current transform. `folds` shades it from left to right. */
export function drawLeaf(ctx: CanvasRenderingContext2D, folds: string[], daylight: number, moonlit = 0) {
  const shade = ctx.createLinearGradient(-0.45, -0.7, 0.45, -0.3);
  [0, 0.49, 0.52, 1].forEach((stop, i) => shade.addColorStop(stop, folds[i]!));
  ctx.fillStyle = shade;
  ctx.fill(LEAF);
  ctx.shadowColor = "transparent";
  if (moonlit) {
    ctx.fillStyle = ctx.strokeStyle = `rgb(172 194 216/${moonlit})`;
    ctx.fill(LEAF);
    ctx.lineWidth = 0.05;
    ctx.stroke(LEAF);
  }
  ctx.lineWidth = 0.011;
  ctx.strokeStyle = `rgb(228 232 176/${0.05 + daylight * 0.2})`;
  ctx.stroke(VEINS);
}
