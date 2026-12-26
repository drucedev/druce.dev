import { cp } from "node:fs/promises";

// Whole SVG units are precise enough at this size and keep the markup small.
const round = Math.round;
// Deterministic pseudo-random in [0, 1) so the build output is stable.
const rand = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const stars = Array.from({ length: 110 }, (_, i) => {
  const x = round(rand(i + 251) * 1000);
  const y = round(rand(i + 361) * 1000);
  return y < 330 || x < 120 || x > 880 ? `M${x} ${y}h.01` : "";
}).join("");

export async function render() {
  const { outputs } = await Bun.build({
    entrypoints: ["src/sky.ts", "src/style.css"],
    target: "browser",
    minify: true,
  });
  const js = await outputs.find(file => file.path.endsWith(".js"))!.text();
  const css = await outputs.find(file => file.path.endsWith(".css"))!.text();
  const template = await Bun.file("src/index.html").text();
  return template
    .replace("<!-- stars -->", `<path d="${stars}" />`)
    .replace("/* styles */", () => css)
    .replace("/* scripts */", () => js);
}

if (import.meta.main) {
  const html = await render();
  await cp("public", "dist", { recursive: true });
  await Bun.write("dist/index.html", html);
}
