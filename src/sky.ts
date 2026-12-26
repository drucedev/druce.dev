import { paintBoughs } from "./bough";
import { createBrush } from "./brush";
import { sizeCanvas } from "./canvas";
import { paintCathedral, paintTerrace } from "./city";
import { paintClouds } from "./clouds";
import { css, mix, type Light } from "./color";
import { setPerches } from "./leaves";
import { paintLindens } from "./lindens";
import { litPath, moonPhase } from "./moon";
import { random } from "./random";
import { currentSeason, season } from "./season";
import { berlinSky } from "./solar";
import { paintTower, towerPlacement } from "./tower";

const { body } = document;
const canvas = document.querySelector<HTMLCanvasElement>(".city")!;
const ctx = canvas.getContext("2d")!;
const themeColor = document.querySelector<HTMLMetaElement>("[name=theme-color]")!;
const moonlit = document.querySelector("#phase")!;

let painted: Light | undefined;
let paintedSize = { width: 0, height: 0 };
let reloading = false;

// Project the incoming light onto the tower, accounting for the screen aspect
// ratio. Both bodies contribute during twilight, without flipping the glint.
function lightNow({ sun, moon, daylight }: ReturnType<typeof berlinSky>): Light {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const { x, y, scale } = towerPlacement(w, h);
  const bearing = (source: typeof sun) => {
    const dx = (source.x / 100) * w - x;
    const dy = (source.y / 100) * h - (y + 152 * scale);
    return dx / (Math.hypot(dx, dy) || 1);
  };
  return { daylight, direction: daylight * bearing(sun) + (1 - daylight) * bearing(moon) };
}

function paintCity(light: Light) {
  sizeCanvas(canvas);
  const { width, height } = canvas;
  const brush = createBrush(ctx, light);
  const r = random(23);
  const tower = towerPlacement(width, height);
  // In proportion to the tower, legible on phones, and never so small that a terrace takes forever.
  const unit = Math.max(tower.scale / 1.05, height / 1650, 0.2);
  paintTerrace(brush, r, height * 0.862, 7.4 * unit, 0.62);
  brush.mist(height * 0.85, 0.35);
  paintCathedral(brush, tower.x - 150 * tower.scale, height * 0.885, tower.scale * 1.05, 0.36);
  paintTower(ctx, light);
  paintTerrace(brush, r, height * 0.905, 10.5 * unit, 0.3);
  brush.mist(height * 0.91, 0.42);
  paintLindens(brush, r);
}

function paint(light: Light) {
  if (!canvas.clientWidth || !canvas.clientHeight) return;
  painted = light;
  paintedSize = { width: canvas.clientWidth, height: canvas.clientHeight };
  paintCity(light);
  paintClouds(light);
  setPerches(paintBoughs(light), light.daylight);
  moonlit.setAttribute("d", litPath(moonPhase(new Date())));
}

function update() {
  if (reloading || (document.hidden && painted)) return;
  if (currentSeason() !== season) {
    reloading = true;
    location.reload();
    return;
  }
  const sky = berlinSky(new Date());
  const { sun, moon, daylight } = sky;
  // Don't illuminate the setting moon with a permanent amber horizon.
  const warmth = Math.max(0, Math.min(1, (sun.x - 75) / 23));
  for (const [name, value] of Object.entries({
    "sun-x": `${sun.x}%`,
    "sun-y": `${sun.y}%`,
    "moon-x": `${moon.x}%`,
    "moon-y": `${moon.y}%`,
    light: `${daylight}`,
    horizon: css(mix([222, 224, 214], [240, 178, 128], warmth)),
  }))
    body.style.setProperty(`--${name}`, value);
  const day = daylight > 0.5;
  body.classList.toggle("day", day);
  themeColor.content = day ? "#7fa6c2" : "#101b29";

  // Repainting is costly, so wait until the change would show.
  const light = lightNow(sky);
  const settled = daylight === 0 || daylight === 1;
  if (
    !painted ||
    Math.abs(daylight - painted.daylight) > 0.02 ||
    (settled && daylight !== painted.daylight) ||
    Math.abs(light.direction - painted.direction) > 0.03
  )
    paint(light);
}

update();
setInterval(update, 1000);
document.addEventListener("visibilitychange", update);

let resizing: Timer;
new ResizeObserver(() => {
  clearTimeout(resizing);
  const { width, height } = paintedSize;
  if (canvas.clientWidth === width && canvas.clientHeight === height) return;
  resizing = setTimeout(() => paint(lightNow(berlinSky(new Date()))), 100);
}).observe(body);
