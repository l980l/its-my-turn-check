import { clamp } from "../core/geometry.js";
import { state } from "../core/state.js";
import { currentBoss, terrainAt } from "./board.js";
import { BOSS_CHAIN } from "./bosses.js";
import { addBurst, addCaptureBurst, addHitBurst } from "./effects.js";
import * as EnemyTraits from "./enemy-traits.js";
import { gainXp } from "./progress.js";

// A long chain hits a boss harder; its health ignores the damage of traits.
function damageTo(e, combo, damage) {
  if (e.boss) return combo > BOSS_CHAIN ? 2 : 1;
  return clamp(Math.floor(damage) || 1, 1, 3);
}

function xpFor(e) {
  if (e.boss) return e.bossXp;
  return e.risk ? 2 : 1;
}

const scoreFor = (e) => (e.boss ? e.bossScore : 100 * (e.maxHp || 1) * (e.risk ? 1.5 : 1));

function leaveEmber({ x, y }) {
  if (!state.emberHazards.some((hazard) => hazard.x === x && hazard.y === y))
    state.emberHazards.push({ x, y, detonateWave: state.wave + 1 });
}

function splitEnemy(enemy) {
  const taken = (x, y) =>
    (state.player.x === x && state.player.y === y) ||
    Boolean(terrainAt(x, y)) ||
    state.items.some((item) => item.x === x && item.y === y);
  const children = EnemyTraits.splitChildren(enemy, state.enemies, taken);
  state.enemies.push(...children.map((child) => ({ ...child })));
  if (children.length) addBurst(enemy.x, enemy.y, "#c084fc", 12);
}

// Ordinary kills break the seals of a sealed boss, which opens when none are left.
function breakSeals(kills) {
  const boss = currentBoss();
  if (!kills || boss?.gimmick !== "blood" || boss.bossPhase !== "sealed") return;
  boss.seals = Math.max(0, boss.seals - kills);
  addBurst(boss.x, boss.y, boss.seals ? "#ff5577" : "#53f0e4", boss.seals ? 12 : 34);
  if (boss.seals) return;
  boss.bossPhase = "vulnerable";
  boss.bossAxis = null;
}

export function damageEnemies(targets, combo, hitSet, damage = 1, source = "direct") {
  const victims = [...new Set(targets)].filter(
    (e) =>
      state.enemies.includes(e) &&
      !hitSet?.has(e) &&
      (!e.boss || e.bossPhase === "vulnerable") &&
      (source !== "trait" || !EnemyTraits.isProtected(e, state.enemies)),
  );
  if (!victims.length) return { hits: 0, kills: 0, points: 0, dead: [] };
  victims.forEach((e) => hitSet?.add(e));
  const dead = [];
  victims.forEach((e) => {
    e.hp = (e.hp || 1) - damageTo(e, combo, damage);
    if (e.hp <= 0) {
      dead.push(e);
      addCaptureBurst(e.x, e.y, combo);
    } else {
      if (e.boss) e.bossPhase = "recover";
      addHitBurst(e.x, e.y, combo);
    }
  });
  state.enemies = state.enemies.filter((e) => !dead.includes(e));
  dead.forEach((enemy) => {
    if (EnemyTraits.has(enemy, "ember")) leaveEmber(enemy);
    if (EnemyTraits.has(enemy, "split")) splitEnemy(enemy);
  });
  breakSeals(dead.filter((e) => !e.boss).length);
  if (dead.length) {
    gainXp(dead.reduce((sum, e) => sum + xpFor(e), 0));
    state.kills += dead.length;
  }
  return {
    hits: victims.length,
    kills: dead.length,
    dead,
    points: dead.reduce((sum, e) => sum + scoreFor(e), 0),
  };
}
