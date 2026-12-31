import { chebyshev } from "../core/geometry.js";
import { activeSynergies, atLevel, levelOf, masteredOf, requireInventory } from "./trait-levels.js";

// What a direct kill sets off: extra strikes, XP and the escape move.
const isFork = ({ x, y }) => Math.abs(x * y) === 2;
const isAhead = ({ x, y, dx, dy }) => x * dx + y * dy > 0;
// Which cells each shape covers. x, y: from the piece to the enemy; dx, dy: the way the piece moved.
const SHAPE_COVERS = {
  adjacent: () => true,
  diagonal: ({ x, y }) => Math.abs(x) === Math.abs(y),
  cross: ({ x, y }) => x === 0 || y === 0,
  fork: isFork,
  forkCross: (at) => isFork(at) || Math.abs(at.x) + Math.abs(at.y) === 1,
  ring: ({ reach, range }) => reach === range,
  forward: (at) => at.x * at.dy === at.y * at.dx && isAhead(at),
  fan: (at) => isAhead(at) && Math.abs(at.x * at.dy - at.y * at.dx) <= at.x * at.dx + at.y * at.dy,
};

function covers(rule, from, enemy, heading) {
  const reach = chebyshev(enemy, from);
  if (!reach || reach > rule.range) return false;
  return SHAPE_COVERS[rule.shape]({ x: enemy.x - from.x, y: enemy.y - from.y, ...heading, reach, range: rule.range });
}

function clearLine(from, to, isWall) {
  if (!isWall) return true;
  let x = from.x;
  let y = from.y;
  const dx = Math.abs(to.x - x);
  const dy = Math.abs(to.y - y);
  const sx = Math.sign(to.x - x);
  const sy = Math.sign(to.y - y);
  let error = dx - dy;
  while (x !== to.x || y !== to.y) {
    const twice = error * 2;
    if (twice > -dy) {
      error -= dy;
      x += sx;
    }
    if (twice < dx) {
      error += dx;
      y += sy;
    }
    if (isWall(x, y)) return false;
  }
  return true;
}

function targetsForRule(rule, context, heading, used) {
  // A knight's jump goes over walls; it only cannot land in one.
  const jumps = rule.shape === "fork" || rule.shape === "forkCross";
  const reachable = (enemy) =>
    jumps ? !context.isWall?.(enemy.x, enemy.y) : clearLine(context.to, enemy, context.isWall);
  return context.enemies
    .filter((enemy) => !enemy.boss && !used.has(enemy) && covers(rule, context.to, enemy, heading) && reachable(enemy))
    .sort(
      (a, b) =>
        (rule.weakest ? (a.hp || 1) - (b.hp || 1) : 0) ||
        chebyshev(a, context.to) - chebyshev(b, context.to) ||
        a.x - b.x ||
        a.y - b.y,
    )
    .slice(0, rule.maxTargets);
}

function canTrigger(rule, context, memory, cooldownId, distance) {
  return (
    rule.shape &&
    (memory.cooldowns[cooldownId] || 0) <= context.wave &&
    distance >= (rule.minDistance || 0) &&
    distance <= (rule.maxDistance || Infinity) &&
    context.chain >= (rule.minChain || 0)
  );
}

function resolve(inventory, context, memory, levels = {}, mastered = {}) {
  requireInventory(inventory);
  const result = { targets: [], xp: 0, fx: [], activated: [] };
  if (!context.directKill) return result;
  memory.cooldowns ||= {};
  const heading = {
    dx: Math.sign(context.to.x - context.from.x),
    dy: Math.sign(context.to.y - context.from.y),
  };
  const distance = chebyshev(context.to, context.from);
  const used = new Set();
  // Fires one rule if it can, on enemies no earlier rule has hit.
  const strike = (rule, cooldownId, fx) => {
    if (!canTrigger(rule, context, memory, cooldownId, distance)) return;
    const targets = targetsForRule(rule, context, heading, used);
    if (!targets.length) return;
    targets.forEach((enemy) => used.add(enemy));
    result.targets.push(...targets);
    result.fx.push({ ...fx, targets });
    result.activated.push(fx.id);
    memory.cooldowns[cooldownId] = context.wave + (rule.cooldown || 0);
  };
  for (const id of inventory) {
    const isMastered = masteredOf(id, mastered);
    const { rule } = atLevel(id, levelOf(id, levels), isMastered);
    if (rule.escape) memory.escapeReady = true;
    if (rule.xpEvery && context.directKills % rule.xpEvery === 0) {
      result.xp = Math.max(result.xp, rule.xp);
      result.activated.push(id);
    }
    strike(rule, id, { id, type: rule.fx, damage: rule.damage || 1, ...(isMastered ? { style: "master" } : {}) });
  }
  for (const { id, rule, fx, recipe } of activeSynergies(inventory))
    if (rule) strike(rule, `synergy:${id}`, { id: recipe[0], type: fx, damage: 1, style: "synergy", synergy: id });
  result.activated = [...new Set(result.activated)];
  return result;
}

function escape(inventory, wave, memory, levels = {}, mastered = {}) {
  requireInventory(inventory);
  const cooldowns = inventory
    .map((id) => atLevel(id, levelOf(id, levels), masteredOf(id, mastered)).rule.escape)
    .filter(Boolean);
  if (!cooldowns.length || !memory.escapeReady || (memory.nextEscapeWave || 0) > wave) return false;
  memory.escapeReady = false;
  memory.nextEscapeWave = wave + Math.min(...cooldowns);
  return true;
}

export { resolve, escape };
