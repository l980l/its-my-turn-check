import { state } from "../core/state.js";
import { isWall, terrainAt } from "../rules/board.js";
import * as TraitSystem from "../rules/traits.js";

// A revived ally is briefly uncapturable. After a revive the next one waits balance.reviveCooldown waves.
const REVIVE_GRACE = 2;
const REVIVE_REACH = 6;

const isFree = (x, y) =>
  !terrainAt(x, y) && !isWall(x, y) && !state.enemies.some((enemy) => enemy.x === x && enemy.y === y);
const steps = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// The square of cells around a point, row by row; `reach` 1 is the eight neighbours and the point itself.
function cellsAround({ x, y }, reach) {
  const side = Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach);
  return side.flatMap((dy) => side.map((dx) => ({ x: x + dx, y: y + dy })));
}

// The two-player traits, and what the rules ask about the partner. The acting player is state.player.
export function createTeamTraits(session) {
  const teamRule = (kind) => {
    const { player } = state;
    return session.balance.teamTraits && player
      ? TraitSystem.coopRule(player.traits, player.traitLevels, kind, player.mastered)
      : null;
  };
  const partner = () => session.roster.find((p) => p !== state.player);
  const ally = () => session.roster.find((p) => p !== state.player && p.alive);
  // Where the ally stands, or where it fell: positional team traits keep working alone.
  const anchor = () => (state.player?.alive && partner()) || null;
  const hasSynergy = (player, id) =>
    session.balance.teamTraits && Boolean(player) && TraitSystem.hasSynergy(player.traits, id);

  function fallenAlly() {
    const slot = session.roster.findIndex((p) => p !== state.player && !p.alive);
    if (slot < 0 || !state.player.alive) return null;
    return { slot, label: `P${slot + 1}`, wait: Math.max(0, (state.coopReviveReady || 0) - state.wave) };
  }

  function reviveCell() {
    const me = state.player;
    for (let reach = 1; reach <= REVIVE_REACH; reach++) {
      const cell = cellsAround(me, reach).find((c) => steps(c, me) === reach && isFree(c.x, c.y));
      if (cell) return cell;
    }
    return { x: me.x, y: me.y + 4 };
  }

  return {
    ally,
    anchor,
    hasSynergy,
    fallenAlly,
    // True when the ally (or its fallen spot) stays put until the enemy turn,
    // so a pin formed now will hold: the ally already acted this wave or is down.
    allySettled() {
      const other = partner();
      return Boolean(other) && (!other.alive || (state.coopActed || []).includes(session.roster.indexOf(other)));
    },
    castleTarget() {
      const other = teamRule("castling") && ally();
      return other && (state.coopCastleReady || 0) <= state.wave ? { x: other.x, y: other.y } : null;
    },
    castle(from) {
      const rule = teamRule("castling");
      const other = ally();
      if (!rule || !other) return;
      other.x = from.x;
      other.y = from.y;
      state.coopCastleReady = state.wave + rule.cooldown;
    },
    rallyStride() {
      const rule = teamRule("rally");
      const other = anchor();
      return rule && other && steps(other, state.player) <= rule.reach ? rule.bonus : 0;
    },
    // Join: empty cells next to the ally, offered as extra moves while off cooldown.
    joinTargets() {
      const other = teamRule("join") && ally();
      if (!other || (state.coopJoinReady || 0) > state.wave) return [];
      return cellsAround(other, 1).filter(
        (cell) => steps(cell, other) && steps(cell, state.player) && isFree(cell.x, cell.y),
      );
    },
    join() {
      const rule = teamRule("join");
      if (rule) state.coopJoinReady = state.wave + rule.cooldown;
      if (hasSynergy(state.player, "escortJoin")) state.coopGuardReady = 0;
    },
    relay() {
      const rule = teamRule("relay");
      const other = ally();
      if (!rule || !other) return false;
      const turn = session.turns[session.roster.indexOf(other)];
      turn.relayMoves = Math.max(turn.relayMoves || 0, rule.moves);
      turn.relayBoost = rule.boost;
      return true;
    },
    // The ally keeps its piece, rank and traits.
    reviveAlly() {
      const fallen = fallenAlly();
      if (!fallen || fallen.wait > 0) return null;
      const revived = session.roster[fallen.slot];
      const turn = session.turns[fallen.slot];
      Object.assign(revived, reviveCell(), { alive: true });
      delete revived.deathReason;
      turn.grace = Math.max(turn.grace || 0, REVIVE_GRACE);
      state.coopReviveReady = state.wave + session.balance.reviveCooldown;
      return { slot: fallen.slot, label: fallen.label, x: revived.x, y: revived.y };
    },
  };
}
