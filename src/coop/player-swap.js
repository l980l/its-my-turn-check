import { copy } from "../core/copy.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { PROMOTIONS } from "../rules/rewards.js";

// The rules play one player at a time, on `state`. These fields differ between the two players, so they are
// swapped in and out with the player whose turn is being played.
const TURN_FIELDS = [
  "chain",
  "displayChain",
  "grace",
  "invincibleBeats",
  "rangeBoostMoves",
  "extendedMoves",
  "traitRerolls",
  "relayMoves",
  "relayBoost",
];
// With teamTraits both players share one XP bar, level and trait set (co-op catalog only).
const TEAM_FIELDS = { xp: 0, rank: 0, traits: {}, traitLevels: {}, traitXp: {}, mastered: {} };
const pickFields = (fields) => Object.fromEntries(fields.map((key) => [key, state[key]]));

export const currentTurn = () => pickFields(TURN_FIELDS);

// Lets the solo rules play as either player of `api`.
export function createPlayerSwap(api) {
  function saveTurn(slot = api.roster.indexOf(state.player)) {
    if (slot >= 0) api.turns[slot] = pickFields(TURN_FIELDS);
  }

  function loadTurn(slot) {
    state.player = api.roster[slot];
    Object.assign(state, api.turns[slot]);
  }

  // Runs a rule as one player, then brings the previous player back.
  function use(slot, operation) {
    const previous = api.roster.indexOf(state.player);
    saveTurn(previous);
    loadTurn(slot);
    const { rank } = state.player;
    try {
      party.executing = true;
      return operation();
    } finally {
      saveTurn(slot);
      party.executing = false;
      shareProgress(slot, rank);
      if (previous >= 0) loadTurn(previous);
    }
  }

  // The acting player's progress is the team's. The first team level promotes
  // every pawn, since a promotion offers a single random piece anyway.
  function shareProgress(slot, rankBefore) {
    const source = api.roster[slot];
    if (!api.balance.teamTraits || !source) return;
    for (const player of api.roster) {
      if (player === source) continue;
      for (const [key, fallback] of Object.entries(TEAM_FIELDS)) player[key] = copy(source[key] ?? fallback);
      if (rankBefore === 0 && source.rank > 0 && player.piece === "pawn")
        player.piece = PROMOTIONS[Math.floor(Math.random() * PROMOTIONS.length)];
    }
  }

  // Draws with another player's progress, without playing as them.
  function borrow(slot, draw) {
    const own = api.roster.indexOf(state.player);
    saveTurn(own);
    loadTurn(slot);
    draw();
    loadTurn(own);
  }

  return { saveTurn, loadTurn, use, borrow };
}
