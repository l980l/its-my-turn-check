import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { I18n } from "../core/text.js";
import * as EnemyTraits from "./enemy-traits.js";

const REMEMBERED_BEATS = 5;

const copyTrail = (trail) => trail.map((step) => ({ ...step, via: step.via && { ...step.via } }));
const copyAll = (list) => list.map((entry) => ({ ...entry }));

// Keeps the last few boards, so the player can look back at how the run ended.
export function rememberRewind(label) {
  if (party.session) return;
  if (!state.running || ["dead", "rewind"].includes(state.phase)) return;
  state.rewindHistory.push({
    label,
    wave: state.wave,
    score: state.score,
    player: {
      ...state.player,
      traits: [...state.player.traits],
      traitLevels: { ...state.player.traitLevels },
      traitXp: { ...state.player.traitXp },
      mastered: { ...state.player.mastered },
    },
    enemies: state.enemies.map((enemy) => ({
      ...enemy,
      enemyTraits: EnemyTraits.traitsOf(enemy),
      face: enemy.face && { ...enemy.face },
      safeCells: enemy.safeCells?.map((cell) => ({ ...cell })),
    })),
    items: copyAll(state.items),
    emberHazards: copyAll(state.emberHazards),
    terrain: copyAll(state.terrain),
    trail: copyTrail(state.trail),
    enemyTrail: copyTrail(state.enemyTrail),
  });
  if (state.rewindHistory.length > REMEMBERED_BEATS) state.rewindHistory.shift();
}

// "CHECKMATE · 폰에게 잡힘": the death reason in a label is a Korean record.
export const sceneLabel = (snapshot) => snapshot.label.split(" · ").map(I18n.record).join(" · ");
