import { chebyshev } from "../core/geometry.js";
import { SYNERGIES } from "./trait-data.js";
import { atLevel, byId, hasSynergy, levelOf, masteredOf, requireInventory } from "./trait-levels.js";

// Co-op shared traits. The coop rule of the owned trait of that kind, with its
// mastery and any two-player synergy applied, or null.
function coopRule(inventory, levels, kind, mastered = {}) {
  const id = inventory.find((owned) => byId[owned]?.base.coop === kind);
  if (!id) return null;
  const rule = atLevel(id, levelOf(id, levels), masteredOf(id, mastered)).rule;
  const owned = new Set(inventory);
  const has = (synergy) => SYNERGIES.find((entry) => entry.id === synergy).recipe.every((part) => owned.has(part));
  if (kind === "rally" && has("warHorn")) return { ...rule, reach: rule.reach * 2 };
  if (kind === "relay" && has("warHorn")) return { ...rule, boost: rule.boost + 1 };
  if (kind === "guard" && has("ironShift")) return { ...rule, reach: rule.reach + 2 };
  if (kind === "join" && has("escortJoin")) return { ...rule, cooldown: Math.max(1, rule.cooldown - 1) };
  if (kind === "pin" && has("chainPrison"))
    return { ...rule, reach: Math.max(rule.reach, coopRule(inventory, levels, "tether", mastered).reach) };
  return rule;
}

// Is the enemy on the line from a to b, or close enough for the tether to touch it?
function isBetween(enemy, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const length = Math.hypot(vx, vy);
  const ex = enemy.x - a.x;
  const ey = enemy.y - a.y;
  const along = (ex * vx + ey * vy) / (length * length);
  return along > 0 && along < 1 && Math.abs(ex * vy - ey * vx) / length <= 0.6;
}

// Direct-kill strikes that originate from the ally (resonance) or the line
// between both players (tether). Callers apply damage; bosses are excluded.
function coopStrikes(inventory, levels, { me, ally, enemies, mastered = {} }) {
  requireInventory(inventory);
  const fx = [];
  if (!ally) return fx;
  const used = new Set();
  const apart = chebyshev(me, ally);
  // Hits the nearest of these enemies that no earlier strike has hit.
  const strike = (list, limit, effect) => {
    const targets = list
      .filter((enemy) => !enemy.boss && !used.has(enemy))
      .sort((a, b) => chebyshev(a, me) - chebyshev(b, me) || a.x - b.x || a.y - b.y)
      .slice(0, limit);
    targets.forEach((enemy) => used.add(enemy));
    if (targets.length) fx.push({ from: me, ...effect, targets });
  };
  const near = (center, range) =>
    enemies.filter((enemy) => chebyshev(enemy, center) >= 1 && chebyshev(enemy, center) <= range);

  if (hasSynergy(inventory, "chainPrison"))
    strike(pinned(inventory, levels, me, ally, enemies, mastered), 4, {
      id: "tether",
      type: "tether",
      damage: 2,
      synergy: "chainPrison",
    });
  const tether = coopRule(inventory, levels, "tether", mastered);
  if (tether && apart >= 2 && apart <= tether.reach)
    strike(
      enemies.filter((enemy) => isBetween(enemy, me, ally)),
      tether.targets,
      { id: "tether", type: "tether", damage: tether.damage || 1 },
    );
  const pincer = coopRule(inventory, levels, "pincer", mastered);
  if (pincer && apart <= pincer.reach)
    strike(near(me, pincer.range), pincer.targets, { id: "pincer", type: "shockwave", damage: pincer.damage || 1 });
  const resonance = coopRule(inventory, levels, "resonance", mastered);
  if (resonance)
    strike(near(ally, resonance.range), resonance.targets, {
      id: "resonance",
      type: "shockwave",
      from: ally,
      damage: resonance.damage || 1,
    });
  if (hasSynergy(inventory, "encircle")) {
    const aroundAlly = near(ally, 2);
    strike(
      near(me, 2).filter((enemy) => aroundAlly.includes(enemy)),
      4,
      { id: "pincer", type: "shockwave", damage: 2, synergy: "encircle" },
    );
  }
  return fx;
}

// Enemies strictly between two aligned players within the pin reach (and,
// once mastered, those right beside that line).
function pinned(inventory, levels, a, b, enemies, mastered = {}) {
  const pin = coopRule(inventory, levels, "pin", mastered);
  if (!pin || !a || !b) return [];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const span = Math.max(Math.abs(dx), Math.abs(dy));
  if (span < 2 || span > pin.reach || !(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) return [];
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  const cells = new Set();
  const width = pin.width || 0;
  for (let step = 1; step < span; step++)
    for (let ox = -width; ox <= width; ox++)
      for (let oy = -width; oy <= width; oy++) cells.add(`${a.x + sx * step + ox},${a.y + sy * step + oy}`);
  cells.delete(`${a.x},${a.y}`);
  cells.delete(`${b.x},${b.y}`);
  return enemies.filter((enemy) => !enemy.boss && cells.has(`${enemy.x},${enemy.y}`));
}

export { coopRule, coopStrikes, pinned };
