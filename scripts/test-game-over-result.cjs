const assert = require("node:assert/strict");
const { createGameHarness } = require("./game-harness.cjs");

// The result screen leads with the score (11-23 UI review P2: a flavour title, and the rank
// line even when it was an error, used to outrank it). One line below says how the run went.
// The rank line is gold only when it reports a rank, and a failed lookup is said once.
let mode = "ok";
const h = createGameHarness({
  fetch: async (url) => {
    if (mode === "down") throw new TypeError("Failed to fetch");
    const rankQuery = url.includes("&score=gt.");
    if (mode === "rankFails" && rankQuery) return { ok: false, headers: { get: () => null }, text: async () => "" };
    // Two scores above ours (rank 3) and a full board whose 10,000th score is 9,000.
    return { ok: true, headers: { get: () => "0-0/2" }, text: async () => JSON.stringify(rankQuery ? [] : [{ score: 9000 }]) };
  },
});
const { game } = h;
const { ui } = game;
const settle = () => new Promise((resolve) => setImmediate(resolve));
const muted = () => ui.resultRank.classList.contains("muted");
const run = (values) => {
  const S = h.reset({ phase: "player" });
  Object.assign(S, { wave: 23, kills: 9, score: 1234, deathReason: "나이트에게 잡힘" }, values);
  game.over();
  return S;
};

(async () => {
  run();
  assert.equal(ui.resultScore.textContent, "1,234점", "the score is the headline");
  assert.equal(ui.result.textContent, "23턴 · 9개 처치 · 나이트에게 잡힘", "one line: turns, kills, what took the player");
  assert.equal(ui.resultRank.textContent, "현재 점수의 순위를 계산하는 중…");
  assert.equal(muted(), true, "loading is not a rank");
  await settle();
  assert.equal(ui.resultRank.textContent, "현재 점수 기준 예상 3위");
  assert.equal(muted(), false, "a rank is shown in gold");

  run({ deathReason: "잔불 폭발", kills: 0 });
  assert.equal(ui.result.textContent, "23턴 · 0개 처치 · 잔불 폭발", "deaths without a killer keep their reason");

  mode = "rankFails";
  run();
  await settle();
  assert.equal(ui.resultRank.textContent, "현재 점수의 순위를 불러오지 못했습니다.");
  assert.equal(muted(), true, "a missing rank is not shown as one");

  mode = "down";
  run();
  await settle();
  assert.equal(ui.resultRank.textContent, "현재 점수의 순위를 불러오지 못했습니다.");
  assert.equal(muted(), true, "the error is not the loudest line");
  assert.equal(ui.scoreStatus.textContent, "", "the failure is said once, not again below");

  mode = "ok";
  run({ score: 0 });
  assert.equal(ui.resultScore.textContent, "0점");
  assert.equal(ui.resultRank.textContent, "0점 기록은 랭킹에 오르지 않습니다.");
  assert.equal(muted(), true, "a 0-point run has no rank");
  console.log("game over result tests passed: score headline, one line for turns, kills and reason, rank line gold only for a rank, a failed lookup said once");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
