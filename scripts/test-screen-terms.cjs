"use strict";

// One name per thing on screen (11-23 UI review): the counter is TURN, a chess piece is a
// 기물 with a Korean name, trait text says 턴 / 연속 처치 / 달인, and settings are Korean.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createGameHarness } = require("./game-harness.cjs");
const TraitSystem = require("../src/rules/traits.js");

const { readFolder } = require("./source-hash.cjs");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
assert.match(html, /<span>TURN <b id="hp">0<\/b><\/span/, "the HUD counter is TURN");
assert.doesNotMatch(html, /<span>WAVE /, "no WAVE label is left in the HUD");
for (const label of ["화면 밖 적 표시", "적 이동 경로", "화면 크기"])
  assert.ok(html.includes(`<span>${label}</span>`), `settings label ${label}`);
assert.ok(html.includes("<strong>게임 설정</strong>"), "settings title");
assert.doesNotMatch(html, /GAME SETTINGS|OFFSCREEN ICONS|ENEMY PATHS|UI SIZE/, "settings labels are Korean");
const coop = fs.readFileSync(path.join(__dirname, "..", "coop.html"), "utf8") + readFolder("coop-page");
assert.doesNotMatch(coop, /웨이브|내 말|두 말/, "the co-op screens say 턴 and 기물 too");
// Everything a player can read, in one voice: 적 (not 몬스터), 위험한 계약, points in 점, and 합니다 sentences.
const everything = `${html}${coop}${["ui", "rules", "coop", "net"].map(readFolder).join("")}`.replace(
  /^\s*\/\/.*$/gm,
  "",
);
assert.doesNotMatch(everything, /몬스터|위험 계약|\d PTS|\} PTS/, "one word for each thing");
assert.doesNotMatch(everything, /(?:어|아|해|돼|예|에)요[."`]/, "sentences end the same way (~합니다)");

// A capture names the piece in Korean, and the result line counts turns and 점수.
const h = createGameHarness({ seed: 20261214 });
const { game } = h;
let S = h.reset({ phase: "player" });
Object.assign(S, { items: [], terrain: [], emberHazards: [], grace: 0, wave: 14, score: 1200 });
S.player.x = S.player.y = 0;
S.enemies = [{ x: 0, y: -1, type: "pawn", face: { x: 0, y: 1 }, hp: 1, maxHp: 1 }];
game.enemyBeat();
assert.equal(S.phase, "captured");
assert.equal(S.deathReason, "폰에게 잡힘", "the death line names the piece in Korean");
game.over();
assert.equal(game.ui.resultScore.textContent, "1,200점", "the score is the result's headline");
assert.equal(
  game.ui.result.textContent,
  `${S.wave}턴 · 0개 처치 · 폰에게 잡힘`,
  `result line: ${game.ui.result.textContent}`,
);
S = h.reset({ phase: "player" });
S.deathReason = "";
game.over();
assert.match(game.ui.result.textContent, / · 적 기물에게 잡힘$/, "the fallback line calls it a 기물");

// The death replay labels my half of a turn MY TURN, matching ENEMY TURN.
S = h.reset({ phase: "player" });
game.moves();
game.playerMove(S.moves[0]);
assert.equal(S.rewindHistory.at(-1)?.label, "MY TURN", "replay label for my move");

// Trait text, every level, plain and mastered, and the reward card lines: cooldowns in 턴,
// 연속 처치 and 달인.
let checked = 0;
for (const trait of [...TraitSystem.traits, ...TraitSystem.coopTraits]) {
  for (let level = 1; level <= TraitSystem.MAX_LEVEL; level++) {
    for (const mastered of [false, true]) {
      const { desc, brief } = TraitSystem.atLevel(trait.id, level, mastered);
      for (const text of [desc, brief]) {
        assert.doesNotMatch(
          text,
          /\d적 턴|CHAIN|MASTER|웨이브|박자/,
          `${trait.id} Lv.${level}${mastered ? " mastered" : ""}: ${text}`,
        );
        checked++;
      }
    }
    if (level < TraitSystem.MAX_LEVEL) {
      const note = TraitSystem.changeNote(trait.id, level, level + 1);
      assert.doesNotMatch(note, /적 턴|CHAIN|MASTER|웨이브|박자/, `${trait.id} Lv.${level} upgrade: ${note}`);
      checked++;
    }
  }
}
assert.match(TraitSystem.atLevel("astralCrown", 1).desc, /재사용 대기 2턴/, "a cooldown reads 재사용 대기 N턴");

console.log(
  `screen term tests passed: TURN counter, Korean settings, Korean capture lines, MY TURN replay label, ${checked} trait texts`,
);
