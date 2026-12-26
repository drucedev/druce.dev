import { mix, type Light } from "./color";

const canvas = document.querySelector<HTMLCanvasElement>(".clouds")!;
const ctx = canvas.getContext("2d")!;
// Small on purpose: scaling it up to the screen softens the clouds.
const WIDTH = (canvas.width = 420);
const HEIGHT = (canvas.height = 250);

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (t: number) => t * t * (3 - 2 * t);

function hash(x: number, y: number) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function noise(x: number, y: number) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const across = smooth(x - i);
  const top = hash(i, j) + across * (hash(i + 1, j) - hash(i, j));
  const bottom = hash(i, j + 1) + across * (hash(i + 1, j + 1) - hash(i, j + 1));
  return top + smooth(y - j) * (bottom - top);
}

const density = Float32Array.from({ length: WIDTH * HEIGHT }, (_, i) => {
  let y = Math.floor(i / WIDTH) / 36 + 7;
  let x = (i % WIDTH) / 95 + 3;
  x += noise(x * 1.3, y * 1.3) * 0.7;
  let sum = 0;
  for (let octave = 0, weight = 0.5; octave < 6; octave++, weight *= 0.52) {
    sum += weight * noise(x, y);
    x = x * 2.03 + 1.7;
    y = y * 2.03 + 9.2;
  }
  return sum;
});

export function paintClouds({ daylight }: Light) {
  const image = ctx.createImageData(WIDTH, HEIGHT);
  const shadow = mix([44, 58, 78], [186, 197, 208], daylight);
  const highlight = mix([78, 96, 120], [254, 252, 248], daylight);
  density.forEach((here, i) => {
    const x = i % WIDTH;
    const y = Math.floor(i / WIDTH);
    // Thinner cloud up and to the right lets more light through.
    const towardsLight = density[Math.max(0, y - 7) * WIDTH + Math.min(WIDTH - 1, x + 5)]!;
    const lit = clamp(0.62 + (here - towardsLight) * 3.2);
    const cover = smooth(clamp((here - 0.47) / 0.27)) * (0.5 + daylight * 0.35) * clamp((HEIGHT - y) / 90);
    for (let c = 0; c < 3; c++) image.data[i * 4 + c] = shadow[c]! + lit * (highlight[c]! - shadow[c]!);
    image.data[i * 4 + 3] = 255 * cover;
  });
  ctx.putImageData(image, 0, 0);
}
