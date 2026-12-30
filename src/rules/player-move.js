import { EVENTS, emit } from "../core/events.js";
import { knightCorner } from "../core/geometry.js";
import { forwardToSession, party } from "../core/party.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { isWall, wormholeExit } from "./board.js";
import { growChain } from "./chain.js";
import { damageEnemies } from "./combat.js";
import { addBurst, addGrowthEffect, addTraitEffect } from "./effects.js";
import * as EnemyTraits from "./enemy-traits.js";
import { collectItemsAt } from "./field-items.js";
import { updateHiddenGrowth } from "./growth.js";
import { moveOffsets, refreshMoves } from "./movement.js";
import { chainMultiplier, gainXp, xpNeed } from "./progress.js";
import { openUpgrade } from "./rewards.js";
import { rememberRewind } from "./rewind-log.js";
import { STATUS, announce } from "./status.js";
import * as TraitSystem from "./traits.js";

const heldRule = (player, id) =>
  TraitSystem.atLevel(id, player.traitLevels[id] || 1, Boolean(player.mastered[id])).rule;

// What one move has done so far. Every step below adds to it, and the end of the move reads it.
function createTally(player) {
  return {
    combo: state.chain + 1,
    directDamage: Math.max(1, ...player.traits.map((id) => heldRule(player, id).directDamage || 1)),
    // An enemy is hit once per move, whichever effect reaches it first.
    struck: new Set(),
    attacked: false,
    kills: 0,
    directKills: 0,
    points: 0,
    firedTraits: new Set(),
    masteryCredits: {},
    credit(id, kills) {
      if (kills > 0) this.masteryCredits[id] = (this.masteryCredits[id] || 0) + kills;
    },
    fire(ids) {
      ids.forEach((id) => this.firedTraits.add(id));
    },
    add(result) {
      this.attacked ||= result.hits > 0;
      this.kills += result.kills;
      this.points += result.points;
    },
  };
}

// Which traits made this move reachable; the first one earns mastery from its kills.
function findStrideTraits(player, from, to) {
  const reaches = (offsets) => offsets.some(([x, y]) => x === to.x - from.x && y === to.y - from.y);
  if (reaches(moveOffsets(player.piece, []))) return { ids: [], synergy: null };
  const synergy = TraitSystem.activeSynergies(player.traits).find((entry) => entry.id === "royalVector") || null;
  const alone = player.traits.filter((id) => {
    const rule = heldRule(player, id);
    return (rule.stride || rule.royal) && reaches(moveOffsets(player.piece, [id]));
  });
  if (alone.length || !synergy || !reaches(moveOffsets(player.piece))) return { ids: alone, fired: alone, synergy };
  // Only both traits together reach this far.
  return { ids: [synergy.recipe[0]], fired: synergy.recipe, synergy };
}

function trackStep(from, to, via = undefined) {
  const step = { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
  if (via !== undefined) step.via = via;
  state.trail.push({ ...step, life: 1 });
}

function step(player, from, to) {
  player.x = to.x;
  player.y = to.y;
  player.moveNumber = (player.moveNumber || 0) + 1;
  if (state.rangeBoostMoves > 0) state.rangeBoostMoves--;
  if (state.relayMoves > 0) state.relayMoves--;
  emit(EVENTS.sound, { kind: "move" });
  trackStep(from, player, player.piece === "knight" ? knightCorner(from, player) : null);
  const { stride, royal } = TraitSystem.movement(player.traits, player.traitLevels, player.mastered);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (stride && (Math.abs(dx) > 1 || Math.abs(dy) > 1))
    addTraitEffect("stride", player.x, player.y, { dx: Math.sign(dx), dy: Math.sign(dy) });
  if (royal) addTraitEffect("royal", player.x, player.y);
}

// Takes the items and hits the enemies on the cell the player stands on.
function landOn(player, tally, enemies) {
  tally.add(collectItemsAt(player.x, player.y, tally.combo, tally.struck));
  const caught = enemies();
  if (!caught.length) return;
  const result = damageEnemies(caught, tally.combo, tally.struck, tally.directDamage);
  tally.directKills += result.kills;
  tally.add(result);
}

function passWormhole(player, tally) {
  const exit = wormholeExit(player.x, player.y);
  if (!exit) return;
  const entrance = { x: player.x, y: player.y };
  player.x = exit.x;
  player.y = exit.y;
  trackStep(entrance, player);
  addBurst(entrance.x, entrance.y, "#b971ff", 18);
  addBurst(player.x, player.y, "#b971ff", 18);
  landOn(player, tally, () => state.enemies.filter((enemy) => enemy.x === player.x && enemy.y === player.y));
  announce(T("웜홀을 통과했습니다.", "You went through a wormhole."));
}

const traitTargets = (tally) =>
  state.enemies.filter((enemy) => !tally.struck.has(enemy) && !EnemyTraits.isProtected(enemy, state.enemies));

function strikeWithTrait(tally, id, targets, damage) {
  const result = damageEnemies(targets, tally.combo, tally.struck, damage, "trait");
  tally.kills += result.kills;
  tally.points += result.points;
  tally.credit(id, result.kills);
  tally.fire([id]);
}

function applyTraitStrikes(player, from, tally) {
  const resolved = TraitSystem.resolve(
    player.traits,
    {
      from,
      to: player,
      directKill: tally.directKills > 0,
      directKills: player.directKills,
      chain: state.chain + tally.kills,
      wave: state.wave,
      enemies: traitTargets(tally),
      isWall,
    },
    player.traitMemory,
    player.traitLevels,
    player.mastered,
  );
  if (resolved.targets.length)
    resolved.fx.forEach((effect) => {
      strikeWithTrait(
        tally,
        effect.id,
        effect.targets.filter((enemy) => !enemy.boss),
        effect.damage || 1,
      );
      effect.targets.forEach((enemy) =>
        addTraitEffect(effect.type, player.x, player.y, {
          x2: enemy.x,
          y2: enemy.y,
          via: effect.type === "fork" ? knightCorner(player, enemy) : null,
        }),
      );
    });
  return resolved;
}

// Co-op team traits: strikes from the ally (or where it fell) or along the line to it, and relay.
function applyTeamStrikes(player, tally, rallied) {
  const anchor = party.session?.anchor();
  if (!anchor || !tally.directKills) return;
  TraitSystem.coopStrikes(player.traits, player.traitLevels, {
    me: player,
    ally: anchor,
    mastered: player.mastered,
    enemies: traitTargets(tally),
  }).forEach((effect) => {
    strikeWithTrait(tally, effect.id, effect.targets, effect.damage);
    effect.targets.forEach((enemy) =>
      addTraitEffect(effect.type === "tether" ? "echo" : "shockwave", effect.from.x, effect.from.y, {
        x2: enemy.x,
        y2: enemy.y,
      }),
    );
    const synergy = effect.synergy && TraitSystem.SYNERGIES.find((entry) => entry.id === effect.synergy);
    if (synergy) {
      addGrowthEffect("synergy", player.x, player.y, synergy.color);
      tally.fire(synergy.recipe);
    } else if (effect.damage > 1) addGrowthEffect("masterStrike", player.x, player.y);
  });
  if (rallied) tally.credit("rally", tally.directKills);
  if (party.session.relay()) {
    tally.fire(["relay"]);
    tally.credit("relay", tally.directKills);
  }
}

function applyTraitXp(player, tally, xp) {
  if (!xp) return;
  player.traits.forEach((id) => {
    const { xpEvery } = heldRule(player, id);
    if (!xpEvery || !tally.directKills || player.directKills % xpEvery !== 0) return;
    tally.fire([id]);
    tally.credit(id, tally.directKills);
  });
  gainXp(xp);
  addTraitEffect("spark", player.x, player.y);
}

const MAX_GROWTH_EFFECTS = 3;

function showGrowthEffects(player, tally, traitFx, stride) {
  const shown = new Set();
  traitFx
    .filter((effect) => effect.style === "synergy" || effect.style === "master")
    .forEach((effect) => {
      const key = effect.synergy || effect.id;
      if (shown.has(key) || shown.size >= MAX_GROWTH_EFFECTS) return;
      shown.add(key);
      const synergy =
        effect.synergy && TraitSystem.activeSynergies(player.traits).find((entry) => entry.id === effect.synergy);
      const kind = effect.style === "master" ? "masterStrike" : "synergy";
      addGrowthEffect(kind, player.x, player.y, synergy?.color);
      if (synergy) tally.fire(synergy.recipe);
    });
  if (!stride.ids.length) return;
  if (stride.synergy) addGrowthEffect("synergy", player.x, player.y, stride.synergy.color);
  else if (stride.ids.some((id) => player.mastered[id])) addGrowthEffect("masterStrike", player.x, player.y);
}

function keepTurn(hint) {
  state.flash = 1;
  refreshMoves();
  if (hint) announce(hint);
}

// An attack, a Silver Necklace or an escape trait keeps the turn; otherwise the enemies move next.
function finishMove(player, tally, scoreGain) {
  if (tally.attacked) {
    growChain(tally.kills);
    keepTurn(
      tally.kills
        ? T(
            `연속 수 ×${state.chain}! +${scoreGain.toLocaleString()}점 · 한 번 더 움직일 수 있습니다.`,
            `Chain ×${state.chain}! +${scoreGain.toLocaleString()} pts · You can move again.`,
          )
        : T(
            "장갑 적을 타격했습니다! 마무리할 때까지 한 번 더 움직이세요.",
            "Hit! The enemy survived, so move again to finish it.",
          ),
    );
    return;
  }
  if (state.extendedMoves > 0) {
    state.extendedMoves--;
    keepTurn(
      T(
        `은 목걸이 — 처치 없이 한 번 더 움직입니다. (${state.extendedMoves}회 남음)`,
        `Silver Necklace — move again without a kill. (${state.extendedMoves} left)`,
      ),
    );
    return;
  }
  if (TraitSystem.escape(player.traits, state.wave, player.traitMemory, player.traitLevels, player.mastered)) {
    player.masteryEscapeReady = true;
    const cooldown = Math.min(...player.traits.map((id) => heldRule(player, id).escape || Infinity));
    const ids = new Set(player.traits.filter((id) => heldRule(player, id).escape === cooldown));
    emit(EVENTS.traitsFired, { ids, chain: state.chain });
    keepTurn();
    addTraitEffect("slip", player.x, player.y);
    if (player.mastered.slipstream) addGrowthEffect("masterStrike", player.x, player.y);
    return;
  }
  state.phase = "enemy";
  state.elapsed = 0;
  announce(
    T("다음 박자에 모든 적이 동시에 움직입니다.", "All enemies move at once on the next beat."),
    STATUS.enemyBeat,
  );
}

export function playerMove(target) {
  if (forwardToSession({ type: "move", move: { x: target.x, y: target.y } })) return;
  if (state.phase !== "player") return;
  rememberRewind("MY TURN");
  const { player } = state;
  const from = { x: player.x, y: player.y };
  const isSpecial = (kind) => state.moves.some((move) => move[kind] && move.x === target.x && move.y === target.y);
  const castles = Boolean(party.session?.castleTarget() && isSpecial("castle"));
  const joins = Boolean(party.session && isSpecial("join"));
  const onTarget = state.enemies.filter((enemy) => enemy.x === target.x && enemy.y === target.y);
  const tally = createTally(player);
  const escaped = player.masteryEscapeReady;
  player.masteryEscapeReady = false;
  const stride = findStrideTraits(player, from, target);
  tally.fire(stride.fired || []);
  // Rally earns mastery from kills made while it extends this move.
  const rallied = Boolean(party.session?.rallyStride());
  if (joins) {
    party.session.join();
    tally.credit("join", 1);
  }
  if (castles) {
    party.session.castle(from);
    tally.credit("castling", 1);
    addTraitEffect("echo", target.x, target.y, { x2: from.x, y2: from.y });
  }

  step(player, from, target);
  landOn(player, tally, () => onTarget);
  passWormhole(player, tally);
  player.directKills += tally.directKills;
  if (stride.ids.length) tally.credit(stride.ids[0], tally.directKills);
  if (escaped) tally.credit("slipstream", tally.directKills);

  const resolved = applyTraitStrikes(player, from, tally);
  applyTeamStrikes(player, tally, rallied);
  if (castles) tally.fire(["castling"]);
  if (joins) tally.fire(["join"]);
  applyTraitXp(player, tally, resolved.xp);
  showGrowthEffects(player, tally, resolved.fx, stride);
  updateHiddenGrowth(tally.masteryCredits);

  const chain = state.chain + tally.kills;
  const scoreGain = tally.kills ? Math.round(tally.points * chainMultiplier(chain)) : 0;
  state.score += scoreGain;
  if (tally.attacked) emit(EVENTS.sound, { kind: "capture", chain: state.chain + Math.max(1, tally.kills) });
  emit(EVENTS.statsChanged);
  emit(EVENTS.traitsFired, { ids: tally.firedTraits, chain });
  if (player.xp >= xpNeed(player.rank)) openUpgrade(true, tally.kills);
  else finishMove(player, tally, scoreGain);
}
