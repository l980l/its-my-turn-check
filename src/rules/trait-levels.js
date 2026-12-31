import { T } from "../core/text.js";
import { COOP_DEFINITIONS, COOP_MASTERY, DEFINITIONS, MASTERIES, MAX_LEVEL, SYNERGIES } from "./trait-data.js";
import { CHANGES, brief, describe } from "./trait-texts.js";

// Each trait at each level, and what a list of owned traits adds up to.
function levelOf(id, levels) {
  const value = Number(levels && levels[id]);
  return Number.isInteger(value) && value >= 1 && value <= MAX_LEVEL ? value : 1;
}

const atIndex = (value, index) => (Array.isArray(value) ? value[index] : value);

// What mastery adds to an attack trait.
function masterAttack(rule, id) {
  const eased = Object.fromEntries(
    ["cooldown", "minChain", "minDistance"].filter((key) => rule[key]).map((key) => [key, Math.max(0, rule[key] - 1)]),
  );
  return {
    ...rule,
    ...eased,
    range: Math.min(4, rule.range + 1),
    maxTargets: Math.min(8, rule.maxTargets + 2),
    damage: ["astralCrown", "circuitSovereign"].includes(id) ? 3 : 2,
  };
}

function masterMovement(rule, id) {
  if (id === "longStride") return { ...rule, stride: Math.min(4, rule.stride + 1) };
  return { ...rule, royal: Math.min(4, rule.royal + 1), ...(id === "royalStep" ? { directDamage: 2 } : {}) };
}

// How each kind of trait turns its base values into the rule of one level.
const GROWTH = {
  attack(base, index, mastered, id) {
    const maxTargets = Array.isArray(base.targets) ? base.targets[index] : base.targets + index;
    const rule = { ...base, range: atIndex(base.range, index), maxTargets, damage: 1 };
    return mastered ? masterAttack(rule, id) : rule;
  },
  coop(base, index, mastered, id) {
    const rule = Object.fromEntries(Object.entries(base).map(([key, value]) => [key, atIndex(value, index)]));
    return mastered ? COOP_MASTERY[id](rule) : rule;
  },
  xp: (base, index, mastered) => (mastered ? { xpEvery: 2, xp: 3 } : { xpEvery: base.every[index], xp: base.xp }),
  escape: (base, index, mastered) => ({ escape: mastered ? 2 : base.cooldown[index] }),
  movement(base, index, mastered, id) {
    const rule = { stride: base.stride ? base.stride[index] : 0, royal: base.royal ? base.royal[index] : 0 };
    return mastered ? masterMovement(rule, id) : rule;
  },
};
const freezeRule = (growth, base, level, mastered = false, id = "") =>
  Object.freeze((GROWTH[growth] || GROWTH.movement)(base, level - 1, mastered, id));
const define = ([id, icon, name, growth, base]) => {
  const rule = freezeRule(growth, base, 1, false, id);
  return Object.freeze({ id, icon, name, growth, base: Object.freeze({ ...base }), rule, desc: describe(rule) });
};
const traits = DEFINITIONS.map(define);
const coopTraits = COOP_DEFINITIONS.map(define);
const byId = Object.freeze(Object.fromEntries([...traits, ...coopTraits].map((trait) => [trait.id, trait])));

function makeLevel(trait, level, mastered) {
  const mastery = MASTERIES[trait.id] || { name: trait.name, desc: "" };
  const rule = freezeRule(trait.growth, trait.base, level, mastered, trait.id);
  return Object.freeze({
    id: trait.id,
    icon: trait.icon,
    name: mastered ? mastery.name : trait.name,
    masterName: mastery.name,
    mastered,
    level,
    rule,
    desc: mastered
      ? `${T("달인", "Mastered")} · ${mastery.desc}${rule.directDamage ? T(" / 직접 공격 2피해 (보스는 1피해)", " / Direct attacks deal 2 damage (1 to bosses)") : ""} / ${describe(rule)}`
      : describe(rule),
    brief: brief(rule),
  });
}

const levelCache = Object.freeze(
  Object.fromEntries(
    [...traits, ...coopTraits].map((trait) => [
      trait.id,
      Object.freeze(
        Array.from({ length: MAX_LEVEL }, (_, index) =>
          Object.freeze([makeLevel(trait, index + 1, false), makeLevel(trait, index + 1, true)]),
        ),
      ),
    ]),
  ),
);

function atLevel(id, level = 1, mastered = false) {
  const trait = byId[id];
  if (!trait) throw new Error(`unknown trait id: ${id}`);
  const normalized = Number.isInteger(level) && level >= 1 && level <= MAX_LEVEL ? level : 1;
  return levelCache[trait.id][normalized - 1][mastered ? 1 : 0];
}

// "" when the two levels play the same.
function changeNote(id, from, to) {
  const before = atLevel(id, from).rule;
  const after = atLevel(id, to).rule;
  return Object.keys(CHANGES)
    .filter((key) => before[key] !== after[key])
    .map((key) => CHANGES[key](before[key] || 0, after[key] || 0))
    .join(" · ");
}

function requireInventory(inventory) {
  if (!Array.isArray(inventory)) throw new TypeError("inventory must be an array of trait ids");
  if (new Set(inventory).size !== inventory.length) throw new Error("inventory cannot contain duplicate trait ids");
  for (const id of inventory) if (!byId[id]) throw new Error(`unknown trait id: ${id}`);
}

function masteredOf(id, mastered) {
  return Boolean(mastered && mastered[id]);
}

function activeSynergies(inventory) {
  requireInventory(inventory);
  const owned = new Set(inventory);
  return SYNERGIES.filter((synergy) => synergy.recipe.every((id) => owned.has(id)));
}

function hasSynergy(inventory, id) {
  return activeSynergies(inventory).some((synergy) => synergy.id === id);
}

Object.freeze(traits);
Object.freeze(coopTraits);
export {
  traits,
  coopTraits,
  byId,
  atLevel,
  changeNote,
  levelOf,
  masteredOf,
  requireInventory,
  activeSynergies,
  hasSynergy,
};
