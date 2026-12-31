import { EVENTS, emit } from "../core/events.js";
import { state } from "../core/state.js";
import { addGrowthEffect } from "./effects.js";
import { refreshMoves } from "./movement.js";
import * as TraitSystem from "./traits.js";

export function updateHiddenGrowth(credits = {}) {
  const masteries = TraitSystem.creditMastery(state.player, credits);
  const synergies = TraitSystem.activeSynergies(state.player.traits).filter(
    (synergy) => !state.discoveredSynergies.includes(synergy.id),
  );
  synergies.forEach((synergy) => {
    state.discoveredSynergies.push(synergy.id);
    state.growthNotices.push({ kind: "synergy", id: synergy.id, color: synergy.color });
    addGrowthEffect("synergy", state.player.x, state.player.y, synergy.color);
  });
  masteries.forEach((id) => {
    state.growthNotices.push({ kind: "mastery", id, color: "#ffd166" });
    addGrowthEffect("mastery", state.player.x, state.player.y);
  });
  if (masteries.length || synergies.length) {
    refreshMoves();
    emit(EVENTS.statsChanged);
    emit(EVENTS.sound, { kind: "upgrade" });
  }
  if (!state.growthNoticeActive) emit(EVENTS.growthNoticed);
  return { masteries, synergies: synergies.map((synergy) => synergy.id) };
}
