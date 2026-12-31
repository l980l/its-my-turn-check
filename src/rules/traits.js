import { MASTERIES, MAX_LEVEL, SLOT_LIMIT, SYNERGIES } from "./trait-data.js";
import { catalogOf, checkMasteries, creditMastery, offer } from "./trait-growth.js";
import {
  activeSynergies,
  atLevel,
  byId,
  changeNote,
  coopTraits,
  hasSynergy,
  levelOf,
  masteredOf,
  requireInventory,
  traits,
} from "./trait-levels.js";
import { escape, resolve } from "./trait-strikes.js";
import { coopRule, coopStrikes, pinned } from "./trait-team.js";

// The trait system as the rest of the game sees it (Facade). The trait-*.js files are its parts.
function movement(inventory, levels = {}, mastered = {}) {
  requireInventory(inventory);
  const result = inventory.reduce(
    (result, id) => {
      const rule = atLevel(id, levelOf(id, levels), masteredOf(id, mastered)).rule;
      return { stride: Math.max(result.stride, rule.stride || 0), royal: Math.max(result.royal, rule.royal || 0) };
    },
    { stride: 0, royal: 0 },
  );
  if (activeSynergies(inventory).some((synergy) => synergy.id === "royalVector"))
    result.stride = Math.min(4, result.stride + 1);
  return result;
}

export const RULE_VERSION = "v0.19.5";
export {
  SLOT_LIMIT,
  MAX_LEVEL,
  MASTERIES,
  SYNERGIES,
  traits,
  coopTraits,
  catalogOf,
  byId,
  coopRule,
  hasSynergy,
  coopStrikes,
  pinned,
  atLevel,
  changeNote,
  checkMasteries,
  creditMastery,
  activeSynergies,
  movement,
  resolve,
  escape,
  offer,
};
