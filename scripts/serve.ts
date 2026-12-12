import { render } from "./build";

const preview = process.argv.includes("--preview");
const assets = preview ? "dist" : "public";
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env.PORT ?? 4321),
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === "/" || pathname === "/index.html") {
      const html = preview ? Bun.file("dist/index.html") : await render();
      return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    if (pathname === "/og.jpg" || pathname === "/apple-touch-icon.png") {
      return new Response(Bun.file(assets + pathname));
    }
    return new Response("Not found", { status: 404 });
  },
});
console.log(server.url.href);
