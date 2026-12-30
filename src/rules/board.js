import { state } from "../core/state.js";

export function terrainAt(x, y) {
  return state.terrain.find((t) => t.x === x && t.y === y);
}

export function currentBoss() {
  return state.enemies.find((e) => e.boss);
}

export function isWall(x, y) {
  return (
    terrainAt(x, y)?.type === "wall" || Boolean(currentBoss()?.scars?.some((cell) => cell.x === x && cell.y === y))
  );
}

export function pathClear(from, to, piece) {
  if (piece === "knight") return true;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  for (let i = 1; i <= steps; i++) if (isWall(from.x + sx * i, from.y + sy * i)) return false;
  return true;
}

export function wormholeExit(x, y) {
  const gate = terrainAt(x, y);
  if (gate?.type !== "wormhole") return null;
  return state.terrain.find((t) => t.type === "wormhole" && t.pair === gate.pair && t !== gate) || null;
}

// A random cell on the edge of the square `radius` cells around the player, facing inwards.
export function rollEdgeCell({ x, y }, radius) {
  const side = Math.floor(Math.random() * 4);
  const along = Math.floor(Math.random() * (radius * 2 + 1)) - radius;
  return [
    { x: x + along, y: y - radius, face: { x: 0, y: 1 } },
    { x: x + radius, y: y + along, face: { x: -1, y: 0 } },
    { x: x + along, y: y + radius, face: { x: 0, y: -1 } },
    { x: x - radius, y: y + along, face: { x: 1, y: 0 } },
  ][side];
}
