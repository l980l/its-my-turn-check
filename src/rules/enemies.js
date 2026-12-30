import { DIAGONAL, KNIGHT_JUMPS, ORTHOGONAL, cellKey, distance } from "../core/geometry.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { currentBoss, isWall, rollEdgeCell, terrainAt } from "./board.js";
import * as EnemyTraits from "./enemy-traits.js";

// What can appear at each player rank; a piece listed twice is twice as likely.
const SPAWN_POOLS = [
  ["pawn"],
  ["pawn", "pawn", "pawn", "knight"],
  ["pawn", "pawn", "knight", "knight", "bishop", "rook"],
  ["pawn", "knight", "rook", "bishop", "bishop", "king"],
  ["pawn", "knight", "rook", "bishop", "king", "queen"],
];
const KING_STEPS = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];
const SLIDES = { bishop: DIAGONAL, rook: ORTHOGONAL, queen: KING_STEPS };

export function spawnEnemy() {
  const p = state.player;
  const { x, y, face } = rollEdgeCell(p, 7 + Math.min(state.wave, 8));
  const pool = SPAWN_POOLS[p.rank] || SPAWN_POOLS.at(-1);
  // Durability tiers use the same seven-color rainbow as the chain.
  // Heavier tiers arrive gradually, then become more common over time.
  const highestTier = state.wave < 14 ? 1 : Math.min(7, 2 + Math.floor((state.wave - 14) / 16));
  const heavyChance = state.wave < 14 ? 0 : Math.min(0.7, 0.22 + (state.wave - 14) * 0.008);
  const maxHp = Math.random() < heavyChance ? 2 + Math.floor(Math.pow(Math.random(), 1.65) * (highestTier - 1)) : 1;
  const risk = state.riskBeats > 0;
  if (
    terrainAt(x, y) ||
    state.enemies.some((enemy) => enemy.x === x && enemy.y === y) ||
    party.session?.roster.some((p) => p.alive && p.x === x && p.y === y)
  )
    return;
  const enemyTraits = state.wave <= 3 ? [] : EnemyTraits.rollTraits(state.elapsedPlaySeconds, risk, Math.random);
  state.enemies.push({
    x,
    y,
    type: pool[Math.floor(Math.random() * pool.length)],
    face,
    hp: maxHp,
    maxHp,
    risk,
    enemyTraits,
    trait: enemyTraits[0] || null,
    splitsLeft: enemyTraits.includes("split") ? 2 : 0,
  });
}

// Where an enemy steps next. It changes nothing, so the enemy turn, the edge warnings and AUTO's
// predictions all ask this one function. Predictions pass their own copy of the enemies.
export function stepToward(e, target = state.player, enemies = state.enemies) {
  const occupied = new Set(enemies.filter((other) => other !== e).map((other) => cellKey(other.x, other.y)));
  const blocked = (cell) => occupied.has(cellKey(cell.x, cell.y)) || isWall(cell.x, cell.y);
  const cellAt = ([dx, dy], steps = 1) => ({ x: e.x + dx * steps, y: e.y + dy * steps });
  const options = [];
  for (const direction of SLIDES[e.type] || [])
    for (let steps = 1; steps <= 3 && !blocked(cellAt(direction, steps)); steps++)
      options.push(cellAt(direction, steps));
  if (!SLIDES[e.type])
    options.push(
      ...(e.type === "knight" ? KNIGHT_JUMPS : KING_STEPS)
        .map((offset) => cellAt(offset))
        .filter((cell) => !blocked(cell)),
    );
  return options.sort((a, b) => distance(a, target) - distance(b, target))[0] || { x: e.x, y: e.y };
}

export function wouldBeCaptured(target, held = new Set()) {
  if (state.grace > 0 || state.invincibleBeats > 0) return false;
  if (
    state.emberHazards.some(
      (hazard) => hazard.x === target.x && hazard.y === target.y && hazard.detonateWave <= state.wave + 1,
    )
  )
    return true;
  const activeBoss = currentBoss();
  // Every boss but a sealed one may move before ordinary enemies do. Keep
  // their future square unknown rather than treating their old square as
  // a wall; this deliberately overestimates danger and prevents a queen
  // or rook from being considered blocked by a boss that will move away.
  const bossWillRelocate = activeBoss && activeBoss.bossPhase !== "sealed";
  const board = state.enemies
    .filter((enemy) => !(enemy.boss && bossWillRelocate))
    .map((enemy) => ({ ...enemy, held: held.has(enemy) }));
  const enemies = board.filter((enemy) => !enemy.boss);
  const used = new Set();
  enemies
    .sort((a, b) => distance(a, target) - distance(b, target))
    .forEach((enemy) => {
      if (used.has("CAPTURE") || enemy.held) return;
      const next = stepToward(enemy, target, board);
      if (next.x === target.x && next.y === target.y) {
        used.add("CAPTURE");
        return;
      }
      if (!used.has(cellKey(next.x, next.y))) {
        enemy.x = next.x;
        enemy.y = next.y;
        used.add(cellKey(next.x, next.y));
      }
    });
  return used.has("CAPTURE");
}

// Healer enemies mend the ones around them.
export function healEnemies() {
  EnemyTraits.heal(state.enemies).forEach(({ healer, target }) => {
    target.hp = Math.min(target.maxHp, target.hp + 1);
    state.effects.push({
      type: "enemyHeal",
      x: healer.x,
      y: healer.y,
      x2: target.x,
      y2: target.y,
      life: 0.45,
      max: 0.45,
    });
  });
}
