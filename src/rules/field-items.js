import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { isWall, rollEdgeCell } from "./board.js";
import { damageEnemies } from "./combat.js";
import { addBurst } from "./effects.js";

export const FIELD_ITEMS = {
  aegis: { icon: "✦", name: "KING'S AEGIS", color: "#8eeaff" },
  stride: { icon: "↔", name: "LONG STRIDE RUNE", color: "#7dffb2" },
  necklace: { icon: "☾", name: "SILVER NECKLACE", color: "#e6e9ff" },
  judgement: { icon: "ϟ", name: "JUDGEMENT", color: "#ffd166" },
  chest: { icon: "▣", name: "TREASURE CHEST", color: "#ffba47" },
};
// Chances in percent, in the order they are rolled.
const ITEM_CHANCES = [
  ["chest", 40],
  ["necklace", 25],
  ["stride", 20],
  ["aegis", 10],
  ["judgement", 5],
];

function rollFieldItem() {
  let roll = Math.random() * 100;
  return ITEM_CHANCES.find(([, chance]) => (roll -= chance) < 0)[0];
}

export function spawnFieldItem() {
  if (state.items.length || state.itemCooldown) return;
  const p = state.player;
  const { x, y } = rollEdgeCell(p, 5 + Math.min(state.wave, 6));
  if (
    isWall(x, y) ||
    state.items.some((item) => item.x === x && item.y === y) ||
    state.enemies.some((e) => e.x === x && e.y === y) ||
    (x === p.x && y === p.y)
  )
    return;
  const type = rollFieldItem();
  state.items.push({ type, x, y, life: 14 });
  state.itemCooldown = 2;
  addBurst(x, y, FIELD_ITEMS[type].color, 14);
}

export function collectItemsAt(x, y, combo, hitSet) {
  const picked = state.items.filter((item) => item.x === x && item.y === y);
  const result = { hits: 0, kills: 0, points: 0, names: [] };
  if (!picked.length) return result;
  state.items = state.items.filter((item) => !picked.includes(item));
  picked.forEach((item) => {
    const data = FIELD_ITEMS[item.type];
    result.names.push(data.name);
    addBurst(x, y, data.color, 24);
    if (item.type === "aegis") state.invincibleBeats = Math.max(state.invincibleBeats, 2);
    if (item.type === "stride") state.rangeBoostMoves = Math.max(state.rangeBoostMoves, 3);
    if (item.type === "necklace") state.extendedMoves = Math.max(state.extendedMoves, 2);
    if (item.type === "chest") {
      const gold = state.wave * 100;
      state.score += gold;
      result.names[result.names.length - 1] += ` +${gold.toLocaleString()}${T("점", " pts")}`;
    }
    if (item.type === "judgement") {
      const hit = damageEnemies([...state.enemies], combo, hitSet);
      result.hits += hit.hits;
      result.kills += hit.kills;
      result.points += hit.points;
    }
  });
  return result;
}
