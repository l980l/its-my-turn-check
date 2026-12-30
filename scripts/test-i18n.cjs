"use strict";

// The language module: a saved choice wins, then the browser language; records made in Korean are shown in English.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "i18n.js"), "utf8");
function load({ language = "ko-KR", saved = null, search = "" } = {}) {
  const store = new Map(saved ? [["its-my-turn-lang-v1", saved]] : []);
  const went = [];
  const window = {
    document: { documentElement: { lang: "ko" }, querySelectorAll: () => [] },
    location: { search, href: `http://x/index.html${search}`, replace: (url) => went.push(url) },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    navigator: { language },
  };
  vm.runInNewContext(source, { window, URL, URLSearchParams });
  return { I18n: window.I18n, store, went, window };
}
assert.equal(load().I18n.lang, "ko", "a Korean browser starts in Korean");
for (const language of ["en-US", "ja-JP", "kok-IN"])
  assert.equal(load({ language }).I18n.lang, "en", `${language} starts in English`);
assert.equal(load({ language: "en-US", saved: "ko" }).I18n.lang, "ko", "the saved choice wins over the browser");
assert.equal(load({ saved: "xx" }).I18n.lang, "ko", "an unknown saved value is ignored");
const asked = load({ search: "?lang=en" });
assert.equal(asked.I18n.lang, "en", "?lang=en opens in English");
assert.equal(asked.store.get("its-my-turn-lang-v1"), "en", "and is remembered");
asked.I18n.apply();
assert.equal(asked.window.document.documentElement.lang, "en", "the page says it is English");
asked.I18n.set("ko");
assert.equal(asked.store.get("its-my-turn-lang-v1"), "ko");
assert.deepEqual(asked.went, ["http://x/index.html"], "a new choice reloads without ?lang, which would win again");
const ko = load().I18n;
const en = load({ saved: "en" }).I18n;
assert.equal(ko.T("폰", "Pawn"), "폰");
assert.equal(en.T("폰", "Pawn"), "Pawn");
assert.equal(ko.record("폰에게 잡힘"), "폰에게 잡힘");
for (const [record, shown] of [
  ["폰에게 잡힘", "Captured by a pawn"],
  ["적에게 잡혔습니다.", "Captured by an enemy"],
  ["적 기물에게 잡힘", "Captured by an enemy"],
  ["잔불 폭발", "Ember blast"],
  ["IRON ROOK의 예고 공격", "IRON ROOK’s charge"],
  ["CHECKMATE BISHOP의 심판", "CHECKMATE BISHOP’s judgement"],
  ["P2 이동", "P2 move"],
  ["적 이동", "Enemy move"],
  ["시작", "Start"],
  ["이어받음", "Took over"],
])
  assert.equal(en.record(record), shown);
assert.equal(en.record("모르는 문장"), "모르는 문장", "an unknown record is shown as it is");
console.log("PASS i18n: saved choice, browser language, ?lang, reload, records.");
