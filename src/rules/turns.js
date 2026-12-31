import { EVENTS, emit } from "../core/events.js";
import { cellKey, distance, knightCorner } from "../core/geometry.js";
import { forwardToSession } from "../core/party.js";
import { captureReason } from "../core/pieces.js";
import { state } from "../core/state.js";
import { currentBoss } from "./board.js";
import { BOSS_EVERY, advanceBoss, bossWouldHit, chooseSafeCells, spawnBoss } from "./bosses.js";
import { endChain } from "./chain.js";
import { addBurst } from "./effects.js";
import { healEnemies, spawnEnemy, stepToward } from "./enemies.js";
import { spawnFieldItem } from "./field-items.js";
import { refreshMoves } from "./movement.js";
import { rememberRewind } from "./rewind-log.js";
import { spawnTerrainByWave } from "./terrain.js";

export const RISK_EVERY = 20;
const RISK_TURNS = 10;

function capturePlayer(reason) {
  state.phase = "captured";
  state.captureTimer = 0.34;
  state.flash = 0;
  state.deathReason = reason;
}

// Embers left by fallen enemies go off. Returns true when that caught the player.
function detonateEmbers(shielded) {
  const detonating = state.emberHazards.filter((hazard) => hazard.detonateWave <= state.wave);
  state.emberHazards = state.emberHazards.filter((hazard) => hazard.detonateWave > state.wave);
  detonating.forEach((hazard) => addBurst(hazard.x, hazard.y, "#ff9f43", 18));
  const caught = detonating.some((hazard) => hazard.x === state.player.x && hazard.y === state.player.y);
  if (shielded || state.grace > 0 || !caught) return false;
  capturePlayer("잔불 폭발");
  return true;
}

// The boss acts before the others. Returns true when it caught the player.
function strikeWithBoss(shielded) {
  const { player } = state;
  const boss = currentBoss();
  const blocked = shielded && boss && bossWouldHit(boss);
  const strike = advanceBoss(shielded);
  if (!strike) {
    if (blocked) addBurst(player.x, player.y, "#8eeaff", 26);
    return false;
  }
  const { bossName } = strike.boss;
  if (strike.sanctuary) {
    addBurst(player.x, player.y, "#ff5577", 48);
    capturePlayer(`${bossName}의 심판`);
    return true;
  }
  strike.boss.x = player.x;
  strike.boss.y = player.y;
  state.enemyTrail.push({ x1: strike.from.x, y1: strike.from.y, x2: player.x, y2: player.y });
  addBurst(player.x, player.y, "#ff5577", 36);
  capturePlayer(`${bossName}의 예고 공격`);
  return true;
}

export function advanceEnemy(enemy, to) {
  const from = { x: enemy.x, y: enemy.y };
  enemy.x = to.x;
  enemy.y = to.y;
  if (from.x === to.x && from.y === to.y) return;
  state.enemyTrail.push({
    x1: from.x,
    y1: from.y,
    x2: to.x,
    y2: to.y,
    via: enemy.type === "knight" ? knightCorner(from, enemy) : null,
  });
}

// Nearest enemies claim their cells first. Returns true when one of them caught the player.
function moveEnemies(shielded) {
  const { player } = state;
  const vulnerable = state.grace <= 0 && !shielded;
  const used = new Set();
  let reached = false;
  let killer = null;
  state.enemies
    .filter((enemy) => !enemy.boss)
    .sort((a, b) => distance(a, player) - distance(b, player))
    .forEach((enemy) => {
      const next = stepToward(enemy);
      const captures = next.x === player.x && next.y === player.y;
      if (captures) {
        reached = true;
        if (killer || !vulnerable) return;
        killer = enemy;
      } else if (used.has(cellKey(next.x, next.y))) return;
      used.add(cellKey(next.x, next.y));
      advanceEnemy(enemy, next);
      if (captures) addBurst(player.x, player.y, "#ff5577", 28);
    });
  if (killer) {
    capturePlayer(captureReason(killer.type));
    return true;
  }
  if (reached && shielded) addBurst(player.x, player.y, "#8eeaff", 20);
  return false;
}

// `itemRolls` is how many chances this wave has to drop an item.
export function reinforce(spawns, itemRolls = spawns) {
  for (let i = 0; i < spawns; i++) spawnEnemy();
  if (state.wave % BOSS_EVERY === 0) spawnBoss();
  spawnTerrainByWave();
  if (Math.random() < 1 - 0.92 ** itemRolls) spawnFieldItem();
  if (state.riskBeats > 0) state.riskBeats--;
}

export function runEnemyTurn() {
  rememberRewind("ENEMY TURN");
  state.wave++;
  const shielded = state.invincibleBeats > 0;
  if (shielded) state.invincibleBeats--;
  if (detonateEmbers(shielded)) return;
  state.itemCooldown = Math.max(0, state.itemCooldown - 1);
  state.items = state.items.filter((item) => --item.life > 0);
  state.trail = [];
  state.enemyTrail = [];
  endChain();
  emit(EVENTS.sound, { kind: "enemy" });
  if (strikeWithBoss(shielded) || moveEnemies(shielded)) return;
  healEnemies();
  state.grace = Math.max(0, state.grace - 1);
  reinforce(state.wave % 4 === 0 ? 2 : 1);
  emit(EVENTS.statsChanged);
  if (state.wave % RISK_EVERY === 0) offerRisk();
  else beginPlayerTurn();
}

export function beginPlayerTurn() {
  state.phase = "player";
  state.flash = 1;
  refreshMoves();
  state.noMove = !state.moves.length;
  if (state.noMove) {
    state.phase = "enemy";
    state.elapsed = 0;
    return;
  }
  const boss = currentBoss();
  if (boss?.bossPhase === "sanctuary" && !boss.safeCells?.length) chooseSafeCells(boss);
}

export function offerRisk() {
  state.phase = "risk";
  emit(EVENTS.riskOffered);
}

export function resolveRisk(accept) {
  if (forwardToSession({ type: "risk", index: accept })) return;
  if (state.phase !== "risk") return;
  emit(EVENTS.riskClosed);
  if (accept) {
    state.riskBeats = RISK_TURNS;
    emit(EVENTS.sound, { kind: "capture", chain: 4 });
  }
  beginPlayerTurn();
}
