const assert = require("node:assert/strict");
const { createGameHarness } = require("./game-harness.cjs");

// Rule-critical counters the board does not draw (risk contract, item effects,
// grace turns, no legal move) appear as chips under the XP bar and update as they change.
const h = createGameHarness();
const { game } = h;
const chips = () => {
  game.tick(h.advance(16));
  return game.ui.statusChips.innerHTML
    .replace(/<[^>]+>/g, "|")
    .split("|")
    .filter(Boolean)
    .join("");
};

let S = h.reset({ phase: "player" });
S.grace = 0;
assert.equal(chips(), "", "no chips without an active effect");

S.phase = "risk";
game.resolveRisk(true);
assert.match(chips(), /위험한 계약 10턴/, "accepting the contract shows its turns left");
game.enemyBeat();
assert.match(chips(), /위험한 계약 9턴/, "the count drops each enemy turn");
S.riskBeats = 1;
assert.match(chips(), /위험한 계약 1턴/, "the last contract turn still shows");

S = h.reset({ phase: "player" });
S.grace = 2;
S.invincibleBeats = 2;
S.rangeBoostMoves = 3;
S.extendedMoves = 1;
const text = chips();
for (const expected of ["준비 턴 2", "무적 2턴", "사거리 +2 · 3회", "처치 없이 턴 유지 1회"])
  assert.ok(text.includes(expected), `missing chip: ${expected} in ${text}`);

S.grace = S.invincibleBeats = S.rangeBoostMoves = S.extendedMoves = 0;
S.phase = "enemy";
S.noMove = true;
assert.equal(chips(), "갈 수 있는 칸 없음", "a turn with no legal move says so");
// A contract offer right after a skipped turn: the old notice no longer applies.
S.phase = "risk";
assert.equal(chips(), "", "the no-move chip only shows during that enemy turn");
S.phase = "enemy";

S.running = false;
assert.equal(chips(), "", "chips clear when the run is not running");

// A new run starts without the last run's no-move notice (reset leaves the phase on "enemy").
S = h.reset({ phase: "enemy" });
S.grace = 0;
assert.equal(chips(), "", "a fresh run shows no stale no-move chip");
console.log("PASS status chips: risk contract count, item effects, grace, no-move, cleared off-run.");
