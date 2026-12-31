import { copy } from "../core/copy.js";
import { state } from "../core/state.js";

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

// The two devices may show different languages, so reward cards travel as ids and levels;
// each device writes their text itself (ui/reward-screen.js).
function withoutText(options) {
  options?.forEach((option) => {
    if (typeof option === "object") for (const key of CARD_TEXTS) delete option[key];
  });
}

// Sends the whole game to the other device, and shows one that was received or recorded.
export function createSnapshots(api, { saveTurn, loadTurn, refresh }) {
  // What one device sends the other: everything but the sender's own view.
  function sharedWorld() {
    const world = copy(state);
    for (const key of LOCAL_FIELDS) delete world[key];
    withoutText(world.upgradeOptions);
    withoutText(world.upgradeHeld?.options);
    return world;
  }

  return {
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
  };
}
