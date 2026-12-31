import { startBgm } from "../audio/music.js";
import { copy } from "../core/copy.js";
import { EVENTS, emit } from "../core/events.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { autoMove } from "../rules/auto-play.js";
import { refreshMoves } from "../rules/movement.js";
import { playerMove } from "../rules/player-move.js";
import { chooseUpgrade, rerollTraits } from "../rules/rewards.js";
import { resetRun } from "../rules/run.js";
import * as TraitSystem from "../rules/traits.js";
import { resolveRisk } from "../rules/turns.js";
import { ui } from "../ui/dom.js";
import { createChoiceView } from "./choice-view.js";
import { debugActions } from "./debug-actions.js";
import { runTeamEnemyTurn } from "./enemy-turn.js";
import { createPlayerSwap, currentTurn } from "./player-swap.js";
import { createSnapshots } from "./snapshots.js";
import { createTeamTraits } from "./team-traits.js";

// Co-op tuning, measured by scripts/simulate-coop-balance.cjs.
const COOP_BALANCE = Object.freeze({
  spawnScale: 1,
  reviveCooldown: 30,
  teamTraits: true,
  xpScale: 2,
  traitCatalog: "coop",
});

const isOpenCard = (index) => Number.isInteger(index) && Boolean(state.upgradeOptions[index]);
const cardsReady = () => performance.now() >= (state.upgradeLock || 0);

// Lets two players share one board. The session (session.js) orders their turns and talks to the network;
// this object carries the turns out with the solo rules and shows one player's view.
export function createCoopRuntime() {
  const api = {
    roster: [],
    turns: [],
    view: 0,
    focus: 0,
    interactive: false,
    onInput: () => {},
    pendingOwner: null,
    suspended: true,
    balance: { ...COOP_BALANCE },
    recommendation: null,
    lastChoice: null,
    planner: null,
    hint: null,
    hintMoves: [],
    vote: null,
  };
  Object.assign(api, createTeamTraits(api));

  const { saveTurn, loadTurn, use, borrow } = createPlayerSwap(api);

  function refresh() {
    if (!api.roster.length) return;
    const slot = Math.min(api.view, api.roster.length - 1);
    saveTurn();
    loadTurn(slot);
    // The partner's legal moves, which this watching player may suggest. Computed
    // first: api.moves leaves state.moves holding the partner's moves.
    api.hintMoves = api.planner != null && api.planner !== slot ? api.moves(api.planner) : [];
    refreshMoves();
    emit(EVENTS.statsChanged);
    choiceView.render(slot);
  }
  const choiceView = createChoiceView(api, { borrow, refresh });

  function carryOutChoice(index, kind) {
    if (state.phase === "risk" && kind === "risk") resolveRisk(Boolean(index));
    else if (state.phase !== "upgrade" || !cardsReady()) return null;
    else if (kind === "reroll") rerollTraits();
    else if (isOpenCard(index)) chooseUpgrade(index);
    else return null;
    return { pending: state.phase === "upgrade", retained: state.phase === "player" };
  }

  Object.defineProperty(api, "catalog", {
    get: () =>
      TraitSystem.catalogOf(api.balance.teamTraits ? api.balance.traitCatalog : "solo").map(({ id, name }) => ({
        id,
        name,
      })),
  });

  return Object.assign(api, createSnapshots(api, { saveTurn, loadTurn, refresh }), {
    players: () => api.roster,
    audio: startBgm,
    choiceReady: cardsReady,

    request(message) {
      // A card tapped by the teammate who is only watching becomes a recommendation.
      const watches =
        message.type === "upgrade" &&
        state.phase === "upgrade" &&
        api.pendingOwner != null &&
        api.pendingOwner !== api.view;
      const command = watches ? { type: "recommend", index: message.index } : message;
      if (api.interactive || command.type !== "move") api.onInput({ ...command, slot: api.view });
    },

    // Tapping the recommended card again withdraws it.
    recommend(slot, index) {
      if (state.phase !== "upgrade" || api.pendingOwner == null || slot === api.pendingOwner || !isOpenCard(index))
        return false;
      const { recommendation } = api;
      api.recommendation = recommendation?.slot === slot && recommendation.index === index ? null : { slot, index };
      refresh();
      return true;
    },

    // Each player may bring a chosen start piece; chosen pieces never promote or swap.
    start(pieces) {
      api.suspended = false;
      api.replaying = false;
      api.roster = [];
      api.turns = [];
      resetRun();
      Object.assign(state, {
        coopSpawnCarry: 0,
        coopReviveReady: 0,
        coopGuardReady: 0,
        coopCastleReady: 0,
        coopJoinReady: 0,
        running: true,
        autoPlay: false,
        dev: false,
        runTicket: null,
      });
      if (pieces) state.startPiece = "coop";
      api.roster = [-2, 2].map((x, slot) => ({
        ...copy(state.player),
        x,
        y: 0,
        alive: true,
        ...(pieces ? { piece: pieces[slot] } : {}),
      }));
      api.turns = api.roster.map(() => copy(currentTurn()));
      state.player = api.roster[0];
      api.view = 0;
      api.focus = 0;
      api.pendingOwner = null;
      state.camera = { x: -2, y: 0 };
      ui.start.classList.add("hidden");
      ui.over.classList.add("hidden");
      refresh();
    },

    moves(slot) {
      if (!api.roster[slot]?.alive) return [];
      return use(slot, () => {
        refreshMoves();
        return copy(state.moves);
      });
    },

    act(slot, move) {
      if (!api.moves(slot).some((m) => m.x === move.x && m.y === move.y)) return { retained: false, pending: false };
      const result = use(slot, () => {
        state.phase = "player";
        if (!state.coopActed?.includes(slot)) state.coopActed = [...(state.coopActed || []), slot];
        playerMove(move);
        return { retained: state.phase === "player", pending: state.phase === "upgrade" };
      });
      api.pendingOwner = result.pending ? slot : null;
      refresh();
      return result;
    },

    pending() {
      if (api.pendingOwner == null) return null;
      return { slot: api.pendingOwner, kind: state.phase === "risk" ? "risk" : "upgrade" };
    },

    choose(slot, index, kind) {
      if (slot !== api.pendingOwner) return null;
      const result = use(slot, () => carryOutChoice(index, kind));
      if (!result) return null;
      // Any choice or reroll changes the cards, so a recommendation lapses.
      api.recommendation = null;
      if (Number.isInteger(index) && kind !== "reroll" && kind !== "risk")
        api.lastChoice = { slot, index, id: (api.lastChoice?.id || 0) + 1 };
      if (!result.pending) api.pendingOwner = null;
      refresh();
      return result;
    },

    // Asks AUTO for a move without playing it: the move comes back as this board's input.
    auto: (slot) =>
      use(slot, () => {
        const before = { phase: state.phase, autoPlay: state.autoPlay };
        const { onInput, interactive } = api;
        let selected = null;
        try {
          party.executing = false;
          api.interactive = true;
          api.onInput = ({ type, move }) => {
            if (type === "move") selected = { x: move.x, y: move.y };
          };
          state.phase = "player";
          state.autoPlay = true;
          refreshMoves();
          autoMove();
          return selected;
        } finally {
          Object.assign(api, { onInput, interactive });
          Object.assign(state, before);
          party.executing = true;
        }
      }),

    enemyTurn() {
      saveTurn();
      runTeamEnemyTurn(api, use);
      refresh();
    },

    present({
      view = 0,
      focus = view,
      interactive = false,
      paused = false,
      planner = null,
      hint = null,
      vote = null,
    } = {}) {
      Object.assign(api, { suspended: false, view, focus, interactive, paused, planner, hint, vote });
      refresh();
    },

    debug: (action, value, slot = api.view) =>
      use(slot, () => {
        debugActions[action]?.(value, api.catalog);
        if (state.phase === "upgrade" || state.phase === "devpick") api.pendingOwner = slot;
        refreshMoves();
        emit(EVENTS.statsChanged);
      }),
  });
}
