import { startBgm } from "../audio/music.js";
import { EVENTS, emit } from "../core/events.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { devXp } from "../dev/dev-tools.js";
import { autoMove } from "../rules/auto-play.js";
import { spawnBoss } from "../rules/bosses.js";
import { updateHiddenGrowth } from "../rules/growth.js";
import { refreshMoves } from "../rules/movement.js";
import { playerMove } from "../rules/player-move.js";
import { PROMOTIONS, chooseUpgrade, rerollTraits } from "../rules/rewards.js";
import { resetRun } from "../rules/run.js";
import * as TraitSystem from "../rules/traits.js";
import { resolveRisk } from "../rules/turns.js";
import { ui } from "../ui/dom.js";
import { createChoiceView } from "./choice-view.js";
import { runTeamEnemyTurn } from "./enemy-turn.js";
import { createTeamTraits } from "./team-traits.js";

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
// Each view keeps its own HUD caches: a copied heldTraitKey or statusChipKey
// would make the other view skip drawing its trait slots or status chips.
const LOCAL_FIELDS = [
  "runTicket",
  "player",
  "camera",
  "heldTraitKey",
  "heldTraitIndex",
  "upgradeDescriptionIndex",
  "statusChipKey",
];
const CARD_TEXTS = ["name", "masterName", "desc", "brief"];
const PIECES = ["pawn", ...PROMOTIONS];
// Co-op tuning, measured by scripts/simulate-coop-balance.cjs.
const COOP_BALANCE = Object.freeze({
  spawnScale: 1,
  reviveCooldown: 30,
  teamTraits: true,
  xpScale: 2,
  traitCatalog: "coop",
});

const copy = (value) => JSON.parse(JSON.stringify(value));
const pickFields = (fields) => Object.fromEntries(fields.map((key) => [key, state[key]]));
const isOpenCard = (index) => Number.isInteger(index) && Boolean(state.upgradeOptions[index]);
const cardsReady = () => performance.now() >= (state.upgradeLock || 0);

// The two devices may show different languages, so reward cards travel as ids and levels;
// each device writes their text itself (ui/reward-screen.js).
function withoutText(options) {
  options?.forEach((option) => {
    if (typeof option === "object") for (const key of CARD_TEXTS) delete option[key];
  });
}

const debugActions = {
  piece(piece) {
    if (PIECES.includes(piece)) state.player.piece = piece;
  },
  xp: devXp,
  trait(id, catalog) {
    const { traits, traitLevels } = state.player;
    if (!catalog.some((trait) => trait.id === id)) return;
    if (traits.includes(id)) traitLevels[id] = Math.min(TraitSystem.MAX_LEVEL, (traitLevels[id] || 1) + 1);
    else if (traits.length < TraitSystem.SLOT_LIMIT) {
      traits.push(id);
      traitLevels[id] = 1;
    }
  },
  master(id) {
    const { traits, traitLevels, traitXp } = state.player;
    const mastery = TraitSystem.MASTERIES[id];
    if (!traits.includes(id) || !mastery) return;
    traitLevels[id] = TraitSystem.MAX_LEVEL;
    traitXp[id] = Math.max(traitXp[id] || 0, mastery.requiredXp);
    updateHiddenGrowth();
  },
  boss: (kind) => spawnBoss(kind || "rook"),
  clear() {
    state.enemies = [];
  },
  spawn({ type, hp }) {
    refreshMoves();
    const cell = state.moves.find((m) => !state.enemies.some((enemy) => enemy.x === m.x && enemy.y === m.y));
    if (cell) state.enemies.push({ ...cell, type, face: { x: 0, y: 1 }, hp, maxHp: hp, enemyTraits: [] });
  },
};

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

  // What one device sends the other: everything but the sender's own view.
  function sharedWorld() {
    const world = copy(state);
    for (const key of LOCAL_FIELDS) delete world[key];
    withoutText(world.upgradeOptions);
    withoutText(world.upgradeHeld?.options);
    return world;
  }

  Object.defineProperty(api, "catalog", {
    get: () =>
      TraitSystem.catalogOf(api.balance.teamTraits ? api.balance.traitCatalog : "solo").map(({ id, name }) => ({
        id,
        name,
      })),
  });

  return Object.assign(api, {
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
      api.turns = api.roster.map(() => copy(pickFields(TURN_FIELDS)));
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

    snapshot() {
      saveTurn();
      return {
        world: sharedWorld(),
        players: copy(api.roster),
        turns: copy(api.turns),
        pendingOwner: api.pendingOwner,
        recommendation: api.recommendation,
        lastChoice: api.lastChoice,
        clock: performance.now(),
        rewardLabels: { eyebrow: state.upgradeEyebrow || "" },
      };
    },

    apply(snapshot) {
      const { camera } = state;
      Object.assign(state, copy(snapshot.world), { camera });
      if (snapshot.rewardLabels) state.upgradeEyebrow = snapshot.rewardLabels.eyebrow;
      api.roster = copy(snapshot.players);
      api.turns = copy(snapshot.turns);
      api.pendingOwner = snapshot.pendingOwner;
      api.recommendation = snapshot.recommendation || null;
      api.lastChoice = snapshot.lastChoice || null;
      loadTurn(api.view);
      // The other device's clock started at another time.
      if (state.phase === "upgrade")
        state.upgradeLock = performance.now() + Math.max(0, (snapshot.world.upgradeLock || 0) - snapshot.clock);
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

    replay(snapshot, view) {
      document.documentElement.classList.add("coop-replay");
      api.view = view;
      api.apply(snapshot);
      state.phase = "coopreplay";
      state.autoPlay = false;
      api.present({ view, focus: view, interactive: false, paused: true });
      Object.assign(state, { moves: [], particles: [], effects: [], camera: { x: state.player.x, y: state.player.y } });
      api.replaying = true;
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
