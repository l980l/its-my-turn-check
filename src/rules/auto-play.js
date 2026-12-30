import { distance } from "../core/geometry.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { currentBoss, wormholeExit } from "./board.js";
import { bossWouldHit } from "./bosses.js";
import { wouldBeCaptured } from "./enemies.js";
import * as EnemyTraits from "./enemy-traits.js";
import { playerMove } from "./player-move.js";
import * as TraitSystem from "./traits.js";

// Enemies a pin from this cell would hold through the next enemy turn, for the
// danger check. Only certain once the ally will not move again before it.
function coopHeld(landing) {
  const anchor = party.session?.anchor();
  const p = state.player;
  if (!anchor || !party.session.balance.teamTraits || !party.session.allySettled()) return new Set();
  return new Set(TraitSystem.pinned(p.traits, p.traitLevels, landing, anchor, state.enemies, p.mastered));
}

// Co-op AUTO: value what the team traits would do from this landing cell.
// Kills are worth the strikes they set off; quiet moves are worth the enemies they pin.
function coopAutoScore(landing, targets, remaining) {
  const anchor = party.session?.anchor();
  const p = state.player;
  if (!anchor || !party.session.balance.teamTraits || !p.traits.some((id) => TraitSystem.byId[id]?.base.coop)) return 0;
  const enemies = remaining.filter((e) => !EnemyTraits.isProtected(e, state.enemies));
  let score = 0;
  if (targets.length) {
    for (const effect of TraitSystem.coopStrikes(p.traits, p.traitLevels, {
      me: landing,
      ally: anchor,
      enemies,
      mastered: p.mastered,
    }))
      score += effect.targets.reduce((sum, e) => sum + ((e.hp || 1) <= effect.damage ? 220 : 90), 0);
    return score;
  }
  // Staying near the ally or lining up the tether measured worse (balance report v0.19.1).
  return TraitSystem.pinned(p.traits, p.traitLevels, landing, anchor, enemies, p.mastered).length * 70;
}

// A move that kills keeps the turn, so nothing can strike back. Wearing down a strong piece is a poor use of it.
function attackScore(targets) {
  const wearsDown = targets.some((e) => !e.boss && (e.hp || 1) > 1 && ["queen", "rook", "bishop"].includes(e.type));
  if (wearsDown) return -2400;
  return 1800 + targets.length * 250 - Math.max(...targets.map((e) => e.hp || 1)) * 35;
}

// What the enemies and the boss could do to a piece that ends its turn on this cell.
function threatsAt(landing, attacks) {
  const boss = currentBoss();
  const judged = boss?.bossPhase === "sanctuary";
  const safe = judged && boss.safeCells?.some((cell) => landing.x === cell.x && landing.y === cell.y);
  return {
    enemies: !attacks && wouldBeCaptured(landing, coopHeld(landing)),
    boss: Boolean(boss) && !judged && bossWouldHit(boss, landing),
    judgement: judged && !safe,
    safe,
  };
}

function quietScore(landing, remaining, threats) {
  const nearest = Math.min(...remaining.map((e) => distance(e, landing)), 99);
  return (
    420 -
    nearest * 24 -
    (threats.enemies ? 5000 : 0) -
    (threats.boss ? 9000 : 0) -
    (threats.judgement ? 12000 : 0) +
    (threats.safe ? 9000 : 0)
  );
}

function rateMove(m) {
  const exit = wormholeExit(m.x, m.y);
  const landing = exit || m;
  const isHit = (e) => (e.x === m.x && e.y === m.y) || (exit && e.x === exit.x && e.y === exit.y);
  const targets = state.enemies.filter((e) => (!e.boss || e.bossPhase === "vulnerable") && isHit(e));
  const remaining = state.enemies.filter((e) => !targets.includes(e) || (e.hp || 1) > 1);
  const attacks = targets.length > 0;
  const threats = threatsAt(landing, attacks);
  const lethal = !attacks && (threats.enemies || threats.boss || threats.judgement);
  let score = attacks ? attackScore(targets) : quietScore(landing, remaining, threats);
  if (targets.some((e) => e.boss)) score += 5000;
  if (exit && !attacks) score -= 80;
  score += coopAutoScore(landing, targets, remaining);
  // A little noise prevents identical boards from producing a rigid loop.
  return { m, score: score + Math.random() * 12, lethal };
}

export function autoMove() {
  if (!state.autoPlay || state.phase !== "player" || !state.moves.length) return;
  const candidates = state.moves.map(rateMove);
  // AUTO cannot judge where a castle/join leaves the ally, so it uses them only to escape.
  const survivable = candidates.filter((candidate) => !candidate.lethal);
  const plain = survivable.filter((candidate) => !candidate.m.castle && !candidate.m.join);
  const choices = [plain, survivable].find((list) => list.length) || candidates;
  choices.sort((a, b) => b.score - a.score);
  playerMove(choices[0].m);
}
