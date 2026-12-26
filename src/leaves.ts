import { front, type Perch } from "./bough";
import { sizeCanvas } from "./canvas";
import { drawLeaf } from "./leaf";
import { season } from "./season";

interface Leaf extends Perch {
  age: number;
  vx: number;
  vy: number;
  roll: number;
  spin: number;
  /** How readily the wind carries it, around 1. */
  drift: number;
  phase: number;
  opacity: number;
}

const canvas = document.querySelector<HTMLCanvasElement>(".leaves")!;
const ctx = canvas.getContext("2d")!;
const card = document.querySelector("main")!;
// Read live: the setting can change while the page is open.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const SECONDS_BETWEEN = season === "autumn" ? 0.75 : 1.4;

let width = 0;
let height = 0;
let dpr = 1;
let daylight = 0;
let perches: Perch[] = [];
let leaves: Leaf[] = [];
let clock = 0;
let nextRelease = 0;
const snow = Array.from({ length: season === "winter" ? 45 : 0 }, () => ({
  x: Math.random(),
  y: Math.random(),
  depth: Math.random(),
  phase: Math.random() * 6,
}));

/** One wind for everything in the air: a steady breeze with slow gusts. */
const gust = (time: number) => 0.8 + 0.35 * Math.sin(time * 0.43) + 0.25 * Math.sin(time * 0.97 + 1.3);

function release() {
  const pick = () => perches[Math.floor(Math.random() * perches.length)]!;
  const reach = (perch: Perch) => perch.x + perch.y * 0.5;
  // The wind reaches the outer leaves first; upright screens use them all so flights stay in view.
  const perch = width > height ? [pick(), pick(), pick(), pick()].reduce((a, b) => (reach(b) > reach(a) ? b : a)) : pick();
  const sway = ((parseFloat(getComputedStyle(front).rotate) || 0) * Math.PI) / 180;
  const cos = Math.cos(sway);
  const sin = Math.sin(sway);
  leaves.push({
    ...perch,
    x: perch.x * cos - perch.y * sin,
    y: perch.x * sin + perch.y * cos,
    angle: perch.angle + sway,
    age: 0,
    vx: 0,
    vy: 0,
    roll: Math.acos(perch.twist),
    spin: 1.1 + Math.random() * 1.5,
    drift: 0.7 + Math.random() * 0.6,
    phase: Math.random() * 6,
    opacity: 1,
  });
}

function step(dt: number) {
  clock += dt;
  for (const flake of snow) {
    flake.y = (flake.y + (0.02 + flake.depth * 0.035) * dt) % 1;
    flake.x = (flake.x + (0.008 * gust(clock) + Math.sin(clock + flake.phase) * 0.004) * dt + 1) % 1;
  }
  if (perches.length && clock > nextRelease) {
    release();
    nextRelease = clock + (SECONDS_BETWEEN * (0.4 + Math.random() * 1.2)) / gust(clock);
  }
  const text = card.getBoundingClientRect();
  const breeze = width * (width > height ? 0.062 : 0.032);
  for (const leaf of leaves) {
    leaf.age += dt;
    // The stem loosens before the wind takes over.
    const free = Math.min(1, leaf.age / 1.6);
    leaf.roll += leaf.spin * free * dt;
    // A leaf lying flat catches more air and sinks more slowly.
    const edgeOn = 1 - Math.abs(Math.cos(leaf.roll));
    const wind = breeze * gust(clock - leaf.x / width) * leaf.drift;
    const flutter = Math.sin(leaf.age * 1.7 + leaf.phase) * 0.018;
    const sink = height * ((0.05 + 0.045 * edgeOn) * (1.5 - leaf.drift * 0.45) + flutter);
    leaf.vx += (wind * free - leaf.vx) * 1.4 * dt;
    leaf.vy += (sink * free - leaf.vy) * 1.8 * dt;
    leaf.x += leaf.vx * dt;
    leaf.y += leaf.vy * dt;
    leaf.angle += (Math.sin(leaf.age * 1.3 + leaf.phase) * 0.9 + 0.25) * free * dt;
    const behindText = leaf.x < text.right + 20 && leaf.y > text.top - 5 && leaf.y < text.bottom;
    leaf.opacity += ((behindText ? 0.12 : 1) - leaf.opacity) * 5 * dt;
  }
  leaves = leaves.filter(leaf => leaf.y < height + leaf.size * 2 && leaf.x < width + leaf.size * 2);
}

function render() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#eef3f8";
  for (const { x, y, depth } of snow) {
    ctx.globalAlpha = 0.35 + depth * 0.4;
    ctx.beginPath();
    ctx.arc(x * width, y * height, 0.7 + depth * 1.7, 0, 7);
    ctx.fill();
  }
  for (const leaf of leaves) {
    // Drift towards the viewer: a little larger by the end of the flight.
    const size = leaf.size * dpr * (1 + Math.min(0.45, leaf.age * 0.035));
    const twist = Math.cos(leaf.roll);
    const cos = Math.cos(leaf.angle) * size;
    const sin = Math.sin(leaf.angle) * size;
    ctx.setTransform(cos * twist, sin * twist, -sin, cos, leaf.x * dpr, leaf.y * dpr);
    ctx.globalAlpha = leaf.opacity;
    drawLeaf(ctx, leaf.folds, daylight, (1 - daylight) * 0.32 * Math.min(1, leaf.age / 2));
  }
  ctx.globalAlpha = 1;
}

let last = 0; // previous frame's timestamp, 0 while paused
let running = false;

function frame(time: number) {
  if (document.hidden || reduceMotion.matches) {
    running = false;
    last = 0;
    render();
    return;
  }
  if (last) step(Math.min((time - last) / 1000, 0.05));
  last = time;
  render();
  requestAnimationFrame(frame);
}

/** The loop stops itself when the page is hidden or motion is reduced. */
function play() {
  if (running) return;
  running = true;
  requestAnimationFrame(frame);
}

/** Take a freshly painted bough. The first one starts with leaves already on their way. */
export function setPerches(next: Perch[], light: number) {
  const [oldWidth, oldHeight] = [width, height];
  dpr = sizeCanvas(canvas);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  daylight = light;
  perches = next;
  if (oldWidth && oldHeight) {
    for (const leaf of leaves) {
      leaf.x *= width / oldWidth;
      leaf.y *= height / oldHeight;
    }
  } else {
    for (let i = 0; i < 400; i++) step(0.05);
  }
  render();
}

document.addEventListener("visibilitychange", play);
reduceMotion.addEventListener("change", play);
play();
