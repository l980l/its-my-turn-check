"use strict";

// English trait text: every trait, level, mastery, synergy, upgrade note and enemy trait is translated, uses the
// names in docs/i18n.md, agrees in number, and says the same values as its rule.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { linkGame } = require("./link-game.cjs");

// Each language gets its own copy of the modules: a module picks its texts once, when it loads.
function load(lang) {
  process.env.GAME_LANG = lang;
  delete require.cache[require.resolve("../i18n.js")];
  const I18n = require("../i18n.js");
  assert.equal(I18n.lang, lang);
  const module = (entry) =>
    new Function("globalThis", `return ${linkGame({ entry, result: `modules["${entry}"]` })}`)({ I18n });
  return {
    Traits: module("rules/traits.js"),
    Enemies: module("rules/enemy-traits.js"),
    Icons: module("render/enemy-trait-icons.js"),
  };
}
const before = process.env.GAME_LANG;
const ko = load("ko");
const en = load("en");
if (before === undefined) delete process.env.GAME_LANG;
else process.env.GAME_LANG = before;

const plain = (text) => text.replaceAll("\u00a0", " ");
const NOUNS = { enemy: "enemies", tile: "tiles", turn: "turns", kill: "kills", move: "moves", target: "targets" };
const PLURAL_AFTER_ONE = new RegExp(`(?<![\\d+.→] ?)\\b1 (?:[a-z-]+ )?(?:${Object.values(NOUNS).join("|")})\\b`);
const SINGULAR_AFTER_MANY = new RegExp(
  `\\b(?:[02-9]|\\d{2,}) (?:(?:regular|direct|pinned) )?(?:${Object.keys(NOUNS).join("|")})\\b`,
);
let checked = 0;
function check(text, where) {
  assert.ok(typeof text === "string" && text.trim(), `${where} has text`);
  assert.doesNotMatch(text, /[ㄱ-ㆎ가-힣]/, `${where} is in English: ${text}`);
  assert.doesNotMatch(text, /undefined|NaN|null|\[object/, `${where} has every value: ${text}`);
  assert.doesNotMatch(plain(text), PLURAL_AFTER_ONE, `${where} has a plural after 1: ${text}`);
  assert.doesNotMatch(plain(text), SINGULAR_AFTER_MANY, `${where} has a singular after a larger number: ${text}`);
  assert.doesNotMatch(text, /up to 1\b/, `${where}: ${text}`);
  checked++;
}
const numbers = (text) => plain(text).match(/\d+/g) || [];
function sameNumbers(korean, english, where) {
  for (const n of numbers(korean))
    assert.ok(numbers(english).includes(n), `${where} keeps the number ${n}: ${english}`);
}

// The glossary's name tables: | 한국어 | English | 한국어 | English |, some rows holding several names split by " · ".
const glossary = new Map();
for (const line of fs.readFileSync(path.join(__dirname, "..", "docs", "i18n.md"), "utf8").split("\n")) {
  if (!line.startsWith("|")) continue;
  const cells = line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
  for (let i = 0; i + 1 < cells.length; i += 2) glossary.set(cells[i], cells[i + 1]);
}
const enemyNames = glossary.get("수호 · 잔불 · 치유 · 분열 (적)").split(" · ");
const named = (korean, english) => {
  assert.ok(glossary.has(korean), `${korean} is in the glossary`);
  assert.equal(english, glossary.get(korean), `${korean} uses its glossary name`);
};

// How each rule value reads in a description. A new rule key must be added here.
const many = (n, noun) => `${n} ${n === 1 ? noun : NOUNS[noun]}`;
const targets = (n) => (n === 1 ? "to 1 regular enemy" : `up to ${n} regular enemies`);
const SAYS = {
  // A knight's move has one fixed length, so its range changes nothing and is not shown.
  range(n, rule) {
    if (["fork", "forkCross"].includes(rule.shape)) return "a knight’s move away";
    if (rule.shape === "forward") return `${n}-tile line`;
    if (rule.shape === "fan") return `${n}-tile fan`;
    return rule.shape === "ring" ? `exactly ${many(n, "tile")} away` : `within ${many(n, "tile")}`;
  },
  // Attack rules keep the base value in targets and the real one in maxTargets.
  maxTargets: targets,
  targets: (n, rule) => ("maxTargets" in rule ? "" : targets(n)),
  damage: (n) => `deal ${n} damage`,
  // A limit of 1 is always met, so the text leaves it out.
  minDistance: (n) => (n > 1 ? `from ${n}+ tiles away` : ""),
  minChain: (n) => (n > 1 ? `${n}-kill streak or higher` : ""),
  cooldown: (n) => (n ? ` · ${n}-turn cooldown` : ""),
  escape: (n) => ` · ${n}-turn cooldown`,
  xpEvery: (n) => `every ${n} direct kills`,
  xp: (n) => `+${n} XP`,
  stride: (n) => (n ? `Base range +${n}` : ""),
  royal: (n) => (n ? `Orthogonal range +${n}` : ""),
  directDamage: (n) => `Direct attacks deal ${n} damage`,
  reach: (n) => `partner within ${many(n, "tile")}`,
  bonus: (n) => `base range +${n}`,
  boost: (n) => `+${n} range`,
  moves: (n) => (n === 1 ? "their next move" : `their next ${n} moves`),
  width: () => "right beside the line",
  weakest: () => "lowest durability first",
  shape: () => "",
  fx: () => "",
  coop: () => "",
};

const all = [...en.Traits.traits, ...en.Traits.coopTraits];
const korean = [...ko.Traits.traits, ...ko.Traits.coopTraits];
assert.deepEqual(
  all.map((trait) => trait.id),
  korean.map((trait) => trait.id),
);
all.forEach((trait, index) => {
  const id = trait.id;
  named(korean[index].name, trait.name);
  named(ko.Traits.MASTERIES[id].name, en.Traits.MASTERIES[id].name);
  check(trait.desc, id);
  check(en.Traits.MASTERIES[id].desc, `${id} mastery`);
  sameNumbers(ko.Traits.MASTERIES[id].desc, en.Traits.MASTERIES[id].desc, `${id} mastery`);
  for (let level = 1; level <= en.Traits.MAX_LEVEL; level++) {
    for (const mastered of [false, true]) {
      const where = `${id} Lv.${level}${mastered ? " mastered" : ""}`;
      const shown = en.Traits.atLevel(id, level, mastered);
      assert.deepEqual(
        shown.rule,
        ko.Traits.atLevel(id, level, mastered).rule,
        `${where} plays the same in both languages`,
      );
      check(shown.name, `${where} name`);
      check(shown.desc, `${where} desc`);
      check(shown.brief, `${where} brief`);
      assert.ok(shown.brief.length <= 40, `${where} brief fits a card: ${shown.brief}`);
      assert.equal(shown.desc.startsWith("Mastered · "), mastered, `${where} says whether it is mastered`);
      if (id === "slipstream") assert.match(shown.desc, / · \d-turn cooldown \(shared by all escape effects\)$/);
      else assert.doesNotMatch(shown.desc, /-turn cooldown.+$/, `${where} ends with its cooldown`);
      const effect = mastered ? shown.desc.slice(shown.desc.indexOf(" / ")) : shown.desc;
      for (const [key, value] of Object.entries(shown.rule)) {
        assert.ok(SAYS[key], `${where}: say how the rule value ${key} reads`);
        assert.ok(effect.includes(SAYS[key](value, shown.rule)), `${where} says ${key} ${value}: ${effect}`);
      }
    }
    for (let to = level + 1; to <= en.Traits.MAX_LEVEL; to++) {
      const where = `${id} ${level} → ${to}`;
      const note = en.Traits.changeNote(id, level, to);
      const original = ko.Traits.changeNote(id, level, to);
      check(note, where);
      assert.deepEqual(numbers(note), numbers(original), `${where} changes the same values: ${note}`);
      assert.equal(note.split(" · ").length, original.split(" · ").length, `${where} has one phrase per value`);
      assert.doesNotMatch(note, / →|→ /, `${where} keeps the arrow on one line`);
    }
  }
});

assert.equal(en.Traits.SYNERGIES.length, ko.Traits.SYNERGIES.length);
en.Traits.SYNERGIES.forEach((synergy, index) => {
  const original = ko.Traits.SYNERGIES[index];
  named(original.name, synergy.name);
  check(synergy.desc, synergy.id);
  sameNumbers(original.desc, synergy.desc, synergy.id);
});

// Enemy traits, and their badges: an id, its English name and its Korean name all draw the same picture.
function drawn(trait) {
  const calls = [];
  const ctx = new Proxy(
    {},
    {
      get:
        (_, key) =>
        (...args) => {
          calls.push([key, ...args]);
        },
      set: (_, key, value) => {
        calls.push([key, value]);
        return true;
      },
    },
  );
  assert.equal(en.Icons.draw(ctx, 10, 10, 20, trait), true, `${trait} draws a badge`);
  return calls;
}
const pictures = new Set();
en.Enemies.ids.forEach((id, index) => {
  const data = en.Enemies.definitions[id];
  const original = ko.Enemies.definitions[id];
  assert.equal(data.name, enemyNames[index], `${id} uses its glossary name`);
  check(data.desc, `enemy ${id}`);
  sameNumbers(original.desc, data.desc, `enemy ${id}`);
  const picture = drawn(id);
  for (const name of [data.name, original.name]) {
    assert.equal(en.Icons.canonicalTrait(name), id);
    assert.deepEqual(drawn(name), picture, `${name} draws the ${id} badge`);
  }
  pictures.add(JSON.stringify(picture));
});
assert.equal(pictures.size, en.Enemies.ids.length, "each enemy trait has its own badge");
console.log(`PASS English traits: ${checked} texts, glossary names, plurals, rule values, enemy badges.`);
