import { cellKey, distance } from "../core/geometry.js";
import { captureReason } from "../core/pieces.js";
import { state } from "../core/state.js";
import { currentBoss } from "../rules/board.js";
import { advanceBoss, bossWouldHit, chooseSafeCells } from "../rules/bosses.js";
import { endChain } from "../rules/chain.js";
import { addDeathBurst } from "../rules/effects.js";
import { healEnemies, stepToward } from "../rules/enemies.js";
import { updateHiddenGrowth } from "../rules/growth.js";
import { refreshMoves } from "../rules/movement.js";
import * as TraitSystem from "../rules/traits.js";
import { RISK_EVERY, advanceEnemy, offerRisk, reinforce } from "../rules/turns.js";

// One enemy turn against both players. `use(slot, operation)` runs a rule as that player.
export function runTeamEnemyTurn(session, use) {
  const { roster, turns, balance } = session;
  const living = () => roster.map((player, slot) => ({ player, slot })).filter(({ player }) => player.alive);
  const nearestTo = (enemy) => living().sort((a, b) => distance(a.player, enemy) - distance(b.player, enemy))[0];
  // Read before the counters go down: a player with one turn left is still safe in this one.
  const safeSlots = turns.map((turn) => turn.invincibleBeats > 0 || turn.grace > 0);

  function kill(slot, reason) {
    const player = roster[slot];
    if (!player?.alive) return;
    player.alive = false;
    player.deathReason = reason;
    addDeathBurst(player.x, player.y);
  }

  function startWave() {
    state.wave++;
    state.elapsed = 0;
    state.coopActed = [];
    state.trail = [];
    state.enemyTrail = [];
    endChain();
    state.itemCooldown = Math.max(0, state.itemCooldown - 1);
    state.items = state.items.filter((item) => --item.life > 0);
    turns.forEach((turn) => {
      turn.chain = 0;
      turn.displayChain = 0;
      turn.invincibleBeats = Math.max(0, turn.invincibleBeats - 1);
      turn.grace = Math.max(0, turn.grace - 1);
    });
    Object.assign(state, turns[roster.indexOf(state.player)]);
  }

  function detonateEmbers() {
    const detonating = state.emberHazards.filter((hazard) => hazard.detonateWave <= state.wave);
    state.emberHazards = state.emberHazards.filter((hazard) => hazard.detonateWave > state.wave);
    roster.forEach((player, slot) => {
      if (!safeSlots[slot] && detonating.some(({ x, y }) => x === player.x && y === player.y)) kill(slot, "잔불 폭발");
    });
  }

  function strikeWithBoss() {
    const boss = currentBoss();
    if (!boss || !living().length) return;
    const target = nearestTo(boss);
    // Evaluate a shared telegraph against both players before advancing it once.
    const victims = living().filter(({ player }) => bossWouldHit(boss, player));
    use(target.slot, () => advanceBoss(true));
    for (const { slot } of victims) if (!safeSlots[slot]) kill(slot, boss.bossName);
  }

  // Guard: a nearby ally recaptures the attacker instead of the victim falling.
  function findGuardian(victim, guard) {
    if (!victim || !guard || (state.coopGuardReady || 0) > state.wave) return null;
    return living().find(
      ({ player, slot }) =>
        slot !== victim.slot &&
        Math.max(Math.abs(player.x - victim.player.x), Math.abs(player.y - victim.player.y)) <= guard.reach,
    );
  }

  function recapture(enemy, guardian, victim, guard) {
    state.enemies = state.enemies.filter((other) => other !== enemy);
    state.coopGuardReady = state.wave + guard.cooldown;
    if (session.hasSynergy(guardian.player, "ironShift")) state.coopCastleReady = 0;
    state.enemyTrail.push({ x1: guardian.player.x, y1: guardian.player.y, x2: enemy.x, y2: enemy.y });
    addDeathBurst(enemy.x, enemy.y);
    state.coopGuardedAt = { x: victim.player.x, y: victim.player.y, wave: state.wave };
  }

  // Returns what pin and guard did, which earns their mastery.
  function moveEnemies() {
    const team = living()[0]?.player;
    const teamPlay = balance.teamTraits && team;
    // Pin: enemies strictly between two aligned players cannot move this turn.
    const pinned = new Set(
      teamPlay && roster.length === 2
        ? TraitSystem.pinned(team.traits, team.traitLevels, roster[0], roster[1], state.enemies, team.mastered)
        : [],
    );
    const guard = teamPlay ? TraitSystem.coopRule(team.traits, team.traitLevels, "guard", team.mastered) : null;
    const credits = {};
    const used = new Set();
    // Same order as solo: nearest enemies claim cells first.
    const toNearest = (enemy) => {
      const target = nearestTo(enemy);
      return target ? distance(target.player, enemy) : 0;
    };
    const queue = state.enemies.filter((enemy) => !enemy.boss).sort((a, b) => toNearest(a) - toNearest(b));
    for (const enemy of queue) {
      const target = nearestTo(enemy);
      if (!target) break;
      const next = stepToward(enemy, target.player);
      const victim = living().find(({ player }) => player.x === next.x && player.y === next.y);
      if (used.has(cellKey(next.x, next.y)) || pinned.has(enemy) || (victim && safeSlots[victim.slot])) continue;
      const guardian = findGuardian(victim, guard);
      if (guardian) {
        recapture(enemy, guardian, victim, guard);
        credits.guard = (credits.guard || 0) + 1;
        continue;
      }
      used.add(cellKey(next.x, next.y));
      advanceEnemy(enemy, next);
      if (victim) kill(victim.slot, captureReason(enemy.type));
    }
    if (pinned.size) credits.pin = pinned.size;
    return credits;
  }

  // The solo rules, around one survivor after the other.
  function endWave() {
    const survivors = living();
    if (!survivors.length) {
      state.phase = "coopover";
      return;
    }
    use(survivors[state.wave % survivors.length].slot, () => {
      // Two-player pressure scales the solo spawn count; the fractional part carries over.
      const base = state.wave % 4 === 0 ? 2 : 1;
      const scale = survivors.length > 1 ? balance.spawnScale : 1;
      const due = (state.coopSpawnCarry || 0) + base * scale;
      const spawns = Math.floor(due + 1e-9);
      state.coopSpawnCarry = due - spawns;
      reinforce(spawns, base);
      if (state.wave % RISK_EVERY === 0) {
        offerRisk();
        session.pendingOwner = survivors[0].slot;
      } else state.phase = "player";
    });
  }

  // Each living player gets SAFE cells within their own reach.
  function shareSafeCells() {
    const boss = currentBoss();
    if (boss?.bossPhase !== "sanctuary" || boss.safeCells.length) return;
    const cells = new Map();
    for (const { slot } of living())
      use(slot, () => {
        refreshMoves();
        chooseSafeCells(boss);
        for (const cell of boss.safeCells)
          if (!cells.has(cellKey(cell.x, cell.y))) cells.set(cellKey(cell.x, cell.y), cell);
      });
    boss.safeCells = [...cells.values()];
  }

  startWave();
  detonateEmbers();
  strikeWithBoss();
  const credits = moveEnemies();
  const credited = living()[0];
  if (Object.keys(credits).length && credited) use(credited.slot, () => updateHiddenGrowth(credits));
  healEnemies();
  endWave();
  shareSafeCells();
}
