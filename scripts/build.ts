import { cp } from "node:fs/promises";

// Whole SVG units are precise enough at this size and keep the markup small.
const round = Math.round;
// Deterministic pseudo-random in [0, 1) so the build output is stable.
const rand = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

// Engraving: eccentric rings that start tight around the highlight and
// widen towards the rim, getting thicker where the sphere turns into shadow.
// Rings sharing a stroke width are merged into one path to keep markup small.
const RADIUS = 100;
const HIGHLIGHT = { x: 34, y: -38 };
const RING_COUNT = 26;
const ringPaths = new Map<number, string>();
for (let k = 0; k < RING_COUNT; k++) {
  const t = ((k + 1) / RING_COUNT) ** 0.85;
  const pull = (1 - t) ** 1.3;
  const [cx, cy, r] = [HIGHLIGHT.x * pull, HIGHLIGHT.y * pull, RADIUS * t * 1.08].map(round) as [number, number, number];
  const width = Math.round((0.25 + 2 * t ** 2.5) * 4) / 4;
  const arc = `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0${-2 * r} 0`;
  ringPaths.set(width, (ringPaths.get(width) ?? "") + arc);
}

const stars = Array.from({ length: 110 }, (_, i) => {
  const x = round(rand(i + 251) * 1000);
  const y = round(rand(i + 361) * 1000);
  return y < 330 || x < 120 || x > 880 ? `M${x} ${y}h1` : "";
}).join("");
const rings = [...ringPaths].map(([width, d]) => `<path d="${d}" stroke-width="${width}" />`).join("");

export async function render() {
  const { outputs } = await Bun.build({
    entrypoints: ["src/main.ts", "src/style.css"],
    target: "browser",
    minify: true,
  });
  const js = await outputs.find(file => file.path.endsWith(".js"))!.text();
  const css = await outputs.find(file => file.path.endsWith(".css"))!.text();
  const template = await Bun.file("src/index.html").text();
  return template
    .replace("<!-- stars -->", `<path d="${stars}" />`)
    .replace("<!-- rings -->", rings)
    .replace("/* styles */", () => css)
    .replace("/* scripts */", () => js);
}

if (import.meta.main) {
  const html = await render();
  await cp("public", "dist", { recursive: true });
  await Bun.write("dist/index.html", html);
}
