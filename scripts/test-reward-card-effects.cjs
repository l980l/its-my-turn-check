"use strict";

// Reward cards say what each trait does, or what this upgrade changes (11-23 UI review P2),
// so three choices compare without opening each description. Both lines come from the same
// rule as desc, cover every trait and level, and renderChoices puts them on the cards.
const TraitSystem = require("../src/rules/traits.js");
const { assert, createGameHarness } = require("./game-harness.cjs");

const all = [...TraitSystem.traits, ...TraitSystem.coopTraits];
const plain = (text) => text.replace(/\u00a0/g, " ");

// Every trait, level and mastery has a brief short enough for a card.
for (const trait of all) {
  for (let level = 1; level <= TraitSystem.MAX_LEVEL; level++) {
    for (const mastered of [false, true]) {
      const brief = TraitSystem.atLevel(trait.id, level, mastered).brief;
      assert.ok(brief && !/undefined|NaN/.test(brief), `${trait.id} Lv.${level} has a brief: ${brief}`);
      assert.ok(plain(brief).length <= 22, `${trait.id} brief fits a card: ${brief}`);
    }
  }
}
const briefs = {
  shockwave: "2칸 이상 이동해 처치 시 주변 타격",
  diagonalBurst: "처치 시 대각선 타격",
  longStride: "기본 사거리 +1",
  royalStep: "상하좌우 이동 +1",
  magnet: "처치 시 주변 약한 적 타격",
  chainSpark: "처치 8회마다 XP +1",
  slipstream: "처치 후 비공격 이동 1회 더",
  astralCrown: "연속 처치 3회부터 바깥 고리 타격",
  circuitSovereign: "연속 처치 2회부터 L자·상하좌우 타격",
  tether: "처치 시 동료와 나 사이 타격",
  rally: "동료 근처에서 기본 사거리 +1",
  guard: "잡혀도 동료가 되잡아 생존",
};
for (const [id, text] of Object.entries(briefs))
  assert.equal(plain(TraitSystem.atLevel(id, 1).brief), text, `${id} brief`);

// An upgrade names every rule value it changes, one phrase each.
for (const trait of all) {
  for (let level = 1; level < TraitSystem.MAX_LEVEL; level++) {
    const before = TraitSystem.atLevel(trait.id, level).rule;
    const after = TraitSystem.atLevel(trait.id, level + 1).rule;
    const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
      (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
    );
    // A level that plays like the one before would be a wasted pick (relay Lv. 5 was, before v0.21.33).
    assert.ok(changed.length, `${trait.id} Lv.${level}→${level + 1} changes a rule value`);
    const note = TraitSystem.changeNote(trait.id, level, level + 1);
    assert.doesNotMatch(note, /undefined|NaN/);
    assert.equal(
      note ? note.split(" · ").length : 0,
      changed.length,
      `${trait.id} Lv.${level}→${level + 1} names ${changed.join(", ")}: "${note}"`,
    );
  }
}
const notes = [
  ["shockwave", 1, "최대 1 → 2기"],
  ["diagonalBurst", 2, "범위 1 → 2칸"],
  ["longStride", 1, "상하좌우 이동 +1 추가"],
  ["longStride", 2, "기본 사거리 +1 → +2"],
  ["chainSpark", 1, "처치 8 → 6회마다 XP"],
  ["slipstream", 1, "재사용 대기 8 → 7턴"],
  ["guard", 4, "동료 거리 3 → 4칸 · 재사용 대기 8 → 6턴"],
  ["rally", 2, "동료 거리 5 → 6칸 · 사거리 +1 → +2"],
  ["relay", 1, "동료 이동 1 → 2회"],
  ["relay", 4, "동료 이동 3 → 4회"],
];
for (const [id, level, text] of notes)
  assert.equal(plain(TraitSystem.changeNote(id, level, level + 1)), text, `${id} Lv.${level}→${level + 1}`);
assert.equal(TraitSystem.changeNote("relay", 3, 3), "", "no change, no note");
assert.match(TraitSystem.changeNote("shockwave", 1, 2), /1\u00a0→\u00a02기/, "a narrow card never splits 1 → 2");

// New traits: each card shows the brief, and a screen reader hears it with the card.
const h = createGameHarness({ withUpgradeUi: true });
h.reset();
const { S, ui } = h.game;
S.player.rank = 2;
h.game.openUpgrade(true);
assert.equal(S.upgradeMode, "trait");
ui.choices.forEach((card, index) => {
  const option = S.upgradeOptions[index];
  const line = card.querySelector(".choice-effect");
  assert.equal(line.textContent, TraitSystem.atLevel(option.id, 1).brief, `${option.id} card shows its brief`);
  assert.equal(line.hidden, false);
  assert.ok(card.attributes["aria-label"].includes(line.textContent), "the card's label includes its effect");
});

// Upgrades: each card shows what this level changes.
h.reset();
Object.assign(S.player, {
  rank: 6,
  traits: ["shockwave", "diagonalBurst", "chainSpark", "longStride", "royalStep", "magnet"],
  traitLevels: { shockwave: 1, diagonalBurst: 2, chainSpark: 1, longStride: 5, royalStep: 5, magnet: 5 },
});
h.game.openUpgrade(true);
const expected = { shockwave: "최대 1 → 2기", diagonalBurst: "범위 1 → 2칸", chainSpark: "처치 8 → 6회마다 XP" };
assert.deepEqual(S.upgradeOptions.map((option) => option.id).sort(), Object.keys(expected).sort());
ui.choices.forEach((card, index) => {
  const id = S.upgradeOptions[index].id;
  assert.equal(plain(card.querySelector(".choice-effect").textContent), expected[id], `${id} card shows its change`);
});

// Other rewards keep their own description line; a card used for a trait before loses its effect.
h.reset();
const maxed = TraitSystem.traits.slice(0, 6).map((trait) => trait.id);
Object.assign(S.player, { rank: 6, traits: maxed, traitLevels: Object.fromEntries(maxed.map((id) => [id, 5])) });
h.game.openUpgrade(true);
assert.equal(S.upgradeMode, "bonus");
assert.equal(ui.choices[0].querySelector(".choice-effect").hidden, true, "the score bonus card has no effect line");
assert.equal(ui.choices[0].querySelector(".choice-effect").textContent, "");
h.reset();
S.player.rank = 4;
h.game.openUpgrade(true);
assert.equal(S.upgradeMode, "fork");
for (const card of ui.choices.slice(0, 2))
  assert.equal(card.querySelector(".choice-effect").hidden, true, "fork cards have no effect line");

console.log(
  `reward card effect tests passed: ${all.length} traits, briefs and change notes for every level, cards for new traits, upgrades and other rewards`,
);
