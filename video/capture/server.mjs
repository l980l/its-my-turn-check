// Serves the repository for recording. game.js gets a few hooks on the way out; the file itself is unchanged.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ttf": "font/ttf" };
function swap(source, from, to) {
  if (source.split(from).length !== 2) throw new Error("capture hook does not match game.js any more: " + from);
  return source.replace(from, () => to);
}
export function patchGame(source) {
  const names = [...source.matchAll(/^  (?:async )?function (\w+)\(/gm)].map((m) => m[1]);
  source = swap(source, 'function tone(freq, duration, type = "sine", volume = 0.2, slide = 1, bus = "sfx") {', 'function tone(freq, duration, type = "sine", volume = 0.2, slide = 1, bus = "sfx") {\n    audioReady(); window.__clock.sounds.push({ at: window.__clock.now, kind: "tone", freq, duration, type, volume, slide, bus }); return;');
  source = swap(source, 'function noise(duration = 0.08, volume = 0.08, bus = "sfx") {', 'function noise(duration = 0.08, volume = 0.08, bus = "sfx") {\n    audioReady(); window.__clock.sounds.push({ at: window.__clock.now, kind: "noise", duration, volume, bus }); return;');
  source = swap(source, "  function spawn() {", "  function spawn() {\n    if (window.__noSpawn) return;");
  source = swap(source, "  function spawnFieldItem() {", "  function spawnFieldItem() {\n    if (window.__noSpawn) return;");
  source = swap(source, "S.autoElapsed >= 0.28", "S.autoElapsed >= (window.__autoDelay ?? 0.28)");
  source = source.replaceAll("S.autoElapsed >= 0.55", "S.autoElapsed >= (window.__autoPick ?? 0.55)");
  return source.replace(/\}\)\(\);\s*$/, `  window.__S = S; window.__G = { ${names.join(", ")} };\n})();\n`);
}
export async function serve(root) {
  const server = http.createServer(async (req, res) => {
    try {
      let file = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
      if (!file.startsWith(root)) throw 0;
      if (file.endsWith("/")) file += "index.html";
      let body = await readFile(file);
      if (file === path.join(root, "game.js")) body = patchGame(body.toString());
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" }).end(body);
    } catch (e) { if (e?.message?.includes("capture hook")) console.error(e.message); res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen({ port: 0, host: "127.0.0.1", backlog: 511 }, r));
  return { url: "http://127.0.0.1:" + server.address().port, close: () => { server.closeAllConnections(); server.close(); } };
}
