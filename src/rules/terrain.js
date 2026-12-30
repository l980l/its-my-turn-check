import { ORTHOGONAL } from "../core/geometry.js";
import { state } from "../core/state.js";
import { terrainAt } from "./board.js";
import { addBurst } from "./effects.js";

function terrainSpot(minDistance = 4) {
  const p = state.player;
  for (let i = 0; i < 36; i++) {
    const radius = minDistance + Math.floor(Math.random() * 5);
    const x = p.x + Math.floor(Math.random() * (radius * 2 + 1)) - radius;
    const y = p.y + Math.floor(Math.random() * (radius * 2 + 1)) - radius;
    if (
      Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) >= minDistance &&
      !terrainAt(x, y) &&
      !state.items.some((item) => item.x === x && item.y === y) &&
      !state.enemies.some((e) => e.x === x && e.y === y)
    )
      return { x, y };
  }
  return null;
}

function randomTerrainShape(type) {
  const size = type === "wall" ? 3 + Math.floor(Math.random() * 4) : 3 + Math.floor(Math.random() * 3);
  const cells = [{ x: 0, y: 0 }];
  while (cells.length < size) {
    const base = cells[Math.floor(Math.random() * cells.length)];
    const [dx, dy] = ORTHOGONAL[Math.floor(Math.random() * ORTHOGONAL.length)];
    const next = { x: base.x + dx, y: base.y + dy };
    if (!cells.some((cell) => cell.x === next.x && cell.y === next.y)) cells.push(next);
  }
  const minX = Math.min(...cells.map((cell) => cell.x));
  const minY = Math.min(...cells.map((cell) => cell.y));
  return cells.map((cell) => ({ x: cell.x - minX, y: cell.y - minY }));
}

function addTerrain(type) {
  if (type === "wormhole") {
    const a = terrainSpot(5);
    const b = terrainSpot(5);
    if (!a || !b || (a.x === b.x && a.y === b.y)) return false;
    const pair = ++state.wormholeId;
    state.terrain.push({ ...a, type, pair }, { ...b, type, pair });
    addBurst(a.x, a.y, "#b971ff", 20);
    addBurst(b.x, b.y, "#b971ff", 20);
    state.terrainNotice = type;
    return true;
  }
  const pattern = randomTerrainShape(type);
  let cells = null;
  for (let i = 0; i < 28; i++) {
    const spot = terrainSpot(5);
    if (!spot) break;
    const candidate = pattern.map(({ x, y }) => ({ x: spot.x + x, y: spot.y + y }));
    if (
      candidate.every(
        (cell) =>
          Math.max(Math.abs(cell.x - state.player.x), Math.abs(cell.y - state.player.y)) >= 3 &&
          !terrainAt(cell.x, cell.y) &&
          !state.items.some((item) => item.x === cell.x && item.y === cell.y) &&
          !state.enemies.some((e) => e.x === cell.x && e.y === cell.y),
      )
    ) {
      cells = candidate;
      break;
    }
  }
  if (!cells) return false;
  state.terrain.push(...cells.map((cell) => ({ ...cell, type })));
  const color = { amplifier: "#5a8dff", inhibitor: "#ff5577" }[type] || "#6d718d";
  cells.forEach((cell) => addBurst(cell.x, cell.y, color, 10));
  state.terrainNotice = type;
  return true;
}

export function spawnTerrainByWave() {
  const count = (type) => state.terrain.filter((t) => t.type === type).length;
  if (state.wave >= 12 && state.wave % 12 === 0 && count("wall") < 9) addTerrain("wall");
  if (state.wave >= 24 && (state.wave - 24) % 18 === 0 && count("amplifier") < 8) addTerrain("amplifier");
  if (state.wave >= 42 && (state.wave - 42) % 24 === 0 && count("inhibitor") < 8) addTerrain("inhibitor");
  if (state.wave >= 60 && (state.wave - 60) % 30 === 0 && count("wormhole") < 6) addTerrain("wormhole");
}
