// Serves the repository for recording. A few modules get hooks on the way out; the files themselves are unchanged.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

// What the scenes call on window.__G, and the module that exports it.
const GAME = {
  "audio/music.js": { startBgm: "startBgm" },
  "core/viewport.js": { pos: "cellToScreen", size: "cellSize", edgeMoveTargets: "edgeMoveTargets" },
  "net/leaderboard-api.js": { startVerifiedRun: "startVerifiedRun" },
  "render/scene.js": { draw: "drawScene" },
  "rules/board.js": { boss: "currentBoss", isWall: "isWall", terrainAt: "terrainAt" },
  "rules/bosses.js": { bossHits: "bossWouldHit", chooseSafeCells: "chooseSafeCells", spawnBoss: "spawnBoss" },
  "rules/enemies.js": { projectedEnemyCapture: "wouldBeCaptured", projectedToward: "stepToward" },
  "rules/movement.js": { moves: "refreshMoves" },
  "rules/player-move.js": { playerMove: "playerMove" },
  "rules/run.js": { reset: "resetRun" },
  "rules/turns.js": { beginPlayerTurn: "beginPlayerTurn" },
  "ui/board-layout.js": { fitBoard: "fitBoard" },
  "ui/hud.js": { hud: "renderHud" },
};
function exposeGame() {
  const files = Object.keys(GAME);
  const names = files.flatMap((file, i) =>
    Object.entries(GAME[file]).map(([name, exported]) => `${name}: game${i}.${exported}`),
  );
  return `${files.map((file, i) => `import * as game${i} from "./${file}";`).join("\n")}
import { state as gameState } from "./core/state.js";
import * as EnemyTraitsModule from "./rules/enemy-traits.js";
import * as TraitSystemModule from "./rules/traits.js";
Object.assign(window, { __S: gameState, __G: { ${names.join(", ")} }, EnemyTraits: EnemyTraitsModule, TraitSystem: TraitSystemModule });
for (const [name, value] of Object.entries(window.__G)) if (typeof value !== "function") throw new Error("capture hook: no module exports " + name);
`;
}

// Sounds are written down instead of played, enemies stop appearing when a scene asks, and AUTO keeps the scene's pace.
const atStart = (head, line) => (source) => swap(source, head, `${head}\n  ${line}`);
const record = (kind, fields) =>
  `audioReady(); window.__clock.sounds.push({ at: window.__clock.now, kind: "${kind}", ${fields} }); return;`;
// Two-player scenes stage their boards on the host's session.
const KEEP_SESSION = `function createKept(engine, changed, ...rest) {
  window.__publish = changed;
  return (window.__session = create(engine, changed, ...rest));
}
export { createKept as create, createCamera };`;
const HOOKS = {
  "src/audio/engine.js": [
    atStart(
      'export function tone(freq, duration, type = "sine", volume = 0.2, slide = 1, bus = "sfx") {',
      record("tone", "freq, duration, type, volume, slide, bus"),
    ),
    atStart(
      'export function noise(duration = 0.08, volume = 0.08, bus = "sfx") {',
      record("noise", "duration, volume, bus"),
    ),
  ],
  "src/rules/enemies.js": [atStart("export function spawnEnemy() {", "if (window.__noSpawn) return;")],
  "src/rules/field-items.js": [atStart("export function spawnFieldItem() {", "if (window.__noSpawn) return;")],
  "src/app/loop.js": [
    (source) => swap(source, "autoAfter(dt, AUTO_MOVE_DELAY,", "autoAfter(dt, window.__autoDelay ?? AUTO_MOVE_DELAY,"),
    (source) =>
      source.replaceAll("autoAfter(dt, AUTO_PICK_DELAY,", "autoAfter(dt, window.__autoPick ?? AUTO_PICK_DELAY,"),
  ],
  "src/coop-page/session.js": [(source) => swap(source, "export { create, createCamera };", KEEP_SESSION)],
  "src/main.js": [(source) => source + exposeGame()],
};
function swap(source, from, to) {
  if (source.split(from).length !== 2) throw new Error(`capture hook does not match src/ any more: ${from}`);
  return source.replace(from, () => to);
}
export const patchModule = (file, source) => (HOOKS[file] || []).reduce((patched, hook) => hook(patched), source);

export async function serve(root) {
  const server = http.createServer(async (req, res) => {
    try {
      let file = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
      if (!file.startsWith(root)) throw 0;
      if (file.endsWith("/")) file += "index.html";
      const name = path.relative(root, file).split(path.sep).join("/");
      let body = await readFile(file);
      if (HOOKS[name]) body = patchModule(name, body.toString());
      res
        .writeHead(200, {
          "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
          "Cache-Control": "no-store",
        })
        .end(body);
    } catch (e) {
      if (e?.message?.includes("capture hook")) console.error(e.message);
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen({ port: 0, host: "127.0.0.1", backlog: 511 }, r));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
