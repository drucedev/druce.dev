import { sizeCanvas } from "./canvas";
import { berlinSky } from "./solar";

const sky = document.querySelector<HTMLCanvasElement>("#sky")!;
const ctx = sky.getContext("2d")!;
let daylight = 0;
let direction = 0;

function blend(night: number[], day: number[], amount = daylight) {
  return `rgba(${night.map((value, i) => value + amount * (day[i]! - value)).join(",")})`;
}

// Project the incoming light onto the tower, accounting for the screen aspect
// ratio. Both bodies contribute during twilight, without flipping the glint.
function lightDirection({ sun, moon, daylight }: ReturnType<typeof berlinSky>) {
  const w = sky.clientWidth;
  const h = sky.clientHeight;
  const { x, y, scale } = towerPlacement(w, h);
  const bearing = (source: typeof sun) => {
    const dx = (source.x / 100) * w - x;
    const dy = (source.y / 100) * h - (y + 152 * scale);
    return dx / (Math.hypot(dx, dy) || 1);
  };
  return daylight * bearing(sun) + (1 - daylight) * bearing(moon);
}

function towerPlacement(w: number, h: number) {
  const scale = Math.min(h * 0.43, w * 0.37) / 368;
  return { x: w * (w / h < 1.3 ? 0.945 : 0.89), y: h * 0.94 - 368 * scale, scale };
}

function fernsehturm(w: number, h: number) {
  const { x, y, scale } = towerPlacement(w, h);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  function shape(color: string | CanvasGradient, d: string) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  }
  const shade = ctx.createLinearGradient(-7, 0, 7, 0);
  const rim = 0.5 + direction * 0.42;
  shade.addColorStop(0, blend([35, 39, 37], [41, 47, 52]));
  shade.addColorStop(rim, blend([113, 111, 99], [225, 180, 103]));
  shade.addColorStop(1, blend([35, 39, 37], [41, 47, 52]));
  shape(shade, "M-4 108H4L6 287Q7 333 14 368H-14Q-7 333-6 287Z");
  shape("#9c937b", "M-1 0H1L3 108H-3Z");
  shape("#bb5433", "M-1 0H1V20H-1ZM-2 34H2V48H-2ZM-2 62H2V76H-2ZM-3 90H3V104H-3Z");
  shape("#665c46", "M-5 105H5V123H-5ZM-8 124H8V132H-8ZM-7 173H7V181H-7Z");
  shape(blend([145, 141, 125], [255, 203, 114]), "M-6 106H5V108H-6ZM-9 124H8V126H-9ZM-8 175H7V177H-8Z");
  const glintX = direction * 16;
  const glintY = 136 + 6 * direction ** 2;
  const metal = ctx.createRadialGradient(glintX, glintY, 0, glintX * 0.6, 144, 31);
  metal.addColorStop(0, blend([211, 206, 189], [255, 240, 170]));
  metal.addColorStop(0.3, blend([118, 116, 105], [200, 159, 91]));
  metal.addColorStop(0.65, blend([62, 63, 56], [100, 88, 62]));
  metal.addColorStop(1, "#252824");
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 152, 22, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = metal;
  ctx.fillRect(-22, 130, 44, 44);
  for (let y = 130; y < 174; y += 4)
    for (let x = -24; x < 24; x += 6) shape("#201f1e44", "M" + (x + (y % 8 ? 0 : 3)) + " " + y + "l3 4h-6Z");
  shape("#191e1c", "M-23 147Q0 150 23 147V158Q0 161-23 158Z");
  for (let x = -21; x <= 21; x += 4) {
    ctx.fillStyle = Math.abs(x - glintX) < 12 ? "#ffcd68" : "#ad884b";
    ctx.fillRect(x, 151 - (x * x) / 300, 2.4, 5);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(glintX, glintY);
  ctx.shadowColor = blend([209, 201, 178], [255, 173, 48]);
  ctx.shadowBlur = 6 * scale;
  ctx.globalAlpha = 0.32 + daylight * 0.68;
  shape(blend([235, 230, 215], [255, 242, 198]), "M0 -9L1 -1L8 0L1 1L0 9L-1 1L-8 0L-1 -1Z");
  ctx.restore();
  ctx.shadowColor = "#ff4d25";
  ctx.fillStyle = "#ff6740";
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function landscape() {
  sizeCanvas(sky);
  const { width: w, height: h } = sky;
  if (!w || !h) return;
  let seed = 17;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const roofs = [
    blend([54, 55, 49], [72, 84, 86]),
    blend([35, 39, 37], [48, 63, 68]),
    blend([16, 20, 21], [21, 32, 37]),
  ];
  const windows = blend([255, 196, 92, 0.53], [161, 183, 186, 0.27]);
  for (let layer = 0; layer < 3; layer++) {
    if (layer === 1) fernsehturm(w, h);
    const base = h * (0.87 + 0.05 * layer);
    // Minimum building width is two pixels, even in a collapsed viewport.
    const unit = Math.max(1, Math.min(w, h) * 0.014);
    for (let x = 0; x < w; ) {
      let width = (2 + r() * 4) * unit,
        y = base - (r() * 4 + Math.sin((x / w) * 12 + layer)) * unit;
      ctx.fillStyle = roofs[layer]!;
      ctx.fillRect(x, y, width, h);
      ctx.fillRect(x + width * 0.2, y - unit * 0.4, width * 0.6, unit * 0.5);
      ctx.fillRect(x + width * 0.8, y - unit, unit * 0.28, unit);
      ctx.fillStyle = windows;
      for (let j = x + unit * 0.4; j < x + width - unit * 0.3; j += unit * 0.65)
        for (let k = y + unit * 0.5; k < h; k += unit * 0.85)
          if (r() < 0.14) ctx.fillRect(j, k, unit * 0.22, unit * 0.35);
      x += width - 0.5;
    }
  }
}

function updateSky() {
  const state = berlinSky(new Date());
  const { sun, moon, daylight: light } = state;
  const style = document.body.style;
  style.setProperty("--sun-x", sun.x + "%");
  style.setProperty("--sun-y", sun.y + "%");
  style.setProperty("--moon-x", moon.x + "%");
  style.setProperty("--moon-y", moon.y + "%");
  style.setProperty("--light", String(light));
  // Don't illuminate the setting moon with a permanent amber horizon.
  const warmth = Math.max(0, Math.min(1, (sun.x - 75) / 23));
  style.setProperty("--horizon", blend([84, 122, 134], [232, 173, 112], warmth));

  const bearing = lightDirection(state);
  if (Math.round(light * 255) !== Math.round(daylight * 255) || Math.abs(bearing - direction) > 0.01) {
    direction = bearing;
    daylight = light;
    landscape();
  }
}

updateSky();
new ResizeObserver(() => {
  direction = lightDirection(berlinSky(new Date()));
  landscape();
}).observe(sky);
setInterval(updateSky, 1000);
document.addEventListener("visibilitychange", updateSky);
