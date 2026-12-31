import { state } from "../core/state.js";
import { devXp } from "../dev/dev-tools.js";
import { spawnBoss } from "../rules/bosses.js";
import { updateHiddenGrowth } from "../rules/growth.js";
import { refreshMoves } from "../rules/movement.js";
import { PROMOTIONS } from "../rules/rewards.js";
import * as TraitSystem from "../rules/traits.js";

const PIECES = ["pawn", ...PROMOTIONS];

// The DEV tools of a two-player game. Each runs as the player it is meant for.
export const debugActions = {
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
