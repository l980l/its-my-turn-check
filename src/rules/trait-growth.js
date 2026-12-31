import { MASTERIES, MAX_LEVEL, SLOT_LIMIT } from "./trait-data.js";
import { atLevel, coopTraits, levelOf, masteredOf, requireInventory, traits } from "./trait-levels.js";

// How a player's traits grow: mastery from use, and the choices of a reward.
const earnedXp = (xp, id) => (Number.isInteger(xp?.[id]) && xp[id] >= 0 ? xp[id] : 0);

function checkMasteries(player) {
  const inventory = Array.isArray(player?.traits) ? player.traits : [];
  requireInventory(inventory);
  const unlocked = inventory.filter((id) => {
    const mastery = MASTERIES[id];
    return (
      mastery &&
      !masteredOf(id, player.mastered) &&
      levelOf(id, player.traitLevels) >= (mastery.level || MAX_LEVEL) &&
      earnedXp(player.traitXp, id) >= mastery.requiredXp
    );
  });
  if (unlocked.length) player.mastered ||= {};
  for (const id of unlocked) player.mastered[id] = true;
  return unlocked;
}

function creditMastery(player, credits) {
  const inventory = Array.isArray(player?.traits) ? player.traits : [];
  requireInventory(inventory);
  const listed = credits && typeof credits === "object" && !Array.isArray(credits) ? Object.entries(credits) : [];
  const valid = listed.filter(([id, count]) => inventory.includes(id) && Number.isInteger(count) && count > 0);
  if (valid.length) player.traitXp ||= {};
  for (const [id, count] of valid) player.traitXp[id] = earnedXp(player.traitXp, id) + count;
  return checkMasteries(player);
}

function shuffled(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

// A catalog name, or an explicit id list (used by balance ablations).
const CATALOGS = { solo: traits, coop: coopTraits, mixed: [...traits, ...coopTraits] };
const catalogOf = (catalog) =>
  Array.isArray(catalog)
    ? CATALOGS.mixed.filter((trait) => catalog.includes(trait.id))
    : CATALOGS[catalog] || CATALOGS.solo;

function offer(random = Math.random, inventory = [], levels = {}, previous = [], catalog = "solo") {
  requireInventory(inventory);
  const owned = new Set(inventory);
  const pool =
    inventory.length < SLOT_LIMIT
      ? catalogOf(catalog)
          .filter((trait) => !owned.has(trait.id))
          .map((trait) => atLevel(trait.id, 1))
      : inventory.filter((id) => levelOf(id, levels) < MAX_LEVEL).map((id) => atLevel(id, levelOf(id, levels) + 1));
  if (!pool.length) return [];
  const prior = new Set(previous.map((candidate) => (typeof candidate === "string" ? candidate : candidate.id)));
  const fresh = shuffled(
    pool.filter((trait) => !prior.has(trait.id)),
    random,
  );
  const repeated = shuffled(
    pool.filter((trait) => prior.has(trait.id)),
    random,
  );
  return [...fresh, ...repeated].slice(0, Math.min(3, pool.length));
}

export { checkMasteries, creditMastery, catalogOf, offer };
