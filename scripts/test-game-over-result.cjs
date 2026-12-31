const assert = require("node:assert/strict");
const { createGameHarness } = require("./game-harness.cjs");

// The result screen leads with the score (11-23 UI review P2: a flavour title, and the rank
// line even when it was an error, used to outrank it). One line below says how the run went.
// The rank line is gold only when it reports a rank, and a failed lookup is said once.
// Without the lookup the record form never opens, so a failed or hanging lookup offers a retry.
let mode = "ok";
const held = [];
const timers = [];
const h = createGameHarness({
  setTimeout: (fn, ms) => timers.push({ fn, ms }),
  fetch: async (url) => {
    if (mode === "down") throw new TypeError("Failed to fetch");
    if (mode === "hang") return new Promise(() => {});
    if (mode === "hold") await new Promise((resolve) => held.push(resolve));
    const rankQuery = url.includes("&score=gt.");
    if (mode === "rankFails" && rankQuery) return { ok: false, headers: { get: () => null }, text: async () => "" };
    // Two scores above ours (rank 3) and a full board whose 10,000th score is 9,000.
    return {
      ok: true,
      headers: { get: () => "0-0/2" },
      text: async () => JSON.stringify(rankQuery ? [] : [{ score: 9000 }]),
    };
  },
});
const { game } = h;
const { ui } = game;
const settle = () => new Promise((resolve) => setImmediate(resolve));
const muted = () => ui.resultRank.classList.contains("muted");
const retryShown = () => !ui.rankRetry.classList.contains("hidden");
const formShown = () => !ui.scoreSubmit.classList.contains("hidden");
const LOADING = "현재 점수의 순위를 계산하는 중…";
const FAILED = "현재 점수의 순위를 불러오지 못했습니다.";
const RANK_3 = "현재 점수 기준 예상 3위";
const run = (values) => {
  const S = h.reset({ phase: "player" });
  Object.assign(S, { wave: 23, kills: 9, score: 1234, deathReason: "나이트에게 잡힘" }, values);
  game.over();
  return S;
};

(async () => {
  run();
  assert.equal(ui.resultScore.textContent, "1,234점", "the score is the headline");
  assert.equal(
    ui.result.textContent,
    "23턴 · 9개 처치 · 나이트에게 잡힘",
    "one line: turns, kills, what took the player",
  );
  assert.equal(ui.resultRank.textContent, LOADING);
  assert.equal(muted(), true, "loading is not a rank");
  await settle();
  assert.equal(ui.resultRank.textContent, RANK_3);
  assert.equal(muted(), false, "a rank is shown in gold");
  assert.equal(retryShown(), false, "nothing to retry after a lookup that worked");

  run({ deathReason: "잔불 폭발", kills: 0 });
  assert.equal(ui.result.textContent, "23턴 · 0개 처치 · 잔불 폭발", "deaths without a killer keep their reason");

  mode = "rankFails";
  run();
  await settle();
  assert.equal(ui.resultRank.textContent, FAILED);
  assert.equal(muted(), true, "a missing rank is not shown as one");

  mode = "down";
  run();
  await settle();
  assert.equal(ui.resultRank.textContent, FAILED);
  assert.equal(muted(), true, "the error is not the loudest line");
  assert.equal(ui.scoreStatus.textContent, "", "the failure is said once, not again below");
  assert.equal(retryShown(), true, "a failed lookup offers a retry");
  // Still offline: the retry fails again, and keyboard focus goes back to the button it hid.
  let retryFocus = 0;
  ui.rankRetry.focus = () => retryFocus++;
  ui.rankRetry.handlers.click();
  await settle();
  assert.equal(retryShown(), true, "a retry that fails offers another");
  assert.equal(retryFocus, 1, "and gives the focus back to the button");

  // A TOP 10 score while offline: the record form waits for the retry to reach the board.
  run({ score: 12345 });
  await settle();
  assert.equal(formShown(), false, "no record form without the lookup");
  mode = "ok";
  ui.rankRetry.handlers.click();
  assert.equal(ui.resultRank.textContent, LOADING, "the retry says it is loading again");
  assert.equal(ui.scoreStatus.textContent, "글로벌 랭킹을 확인하는 중…");
  assert.equal(retryShown(), false, "the retry button hides while it loads");
  await settle();
  assert.equal(ui.resultRank.textContent, RANK_3);
  assert.equal(muted(), false);
  assert.equal(formShown(), true, "the retry opens the record form");
  assert.equal(ui.scoreSubmitTitle.textContent, "TOP 10 달성!");
  assert.equal(retryShown(), false, "no retry once the lookup worked");
  assert.equal(retryFocus, 1, "nor focus on the hidden button");

  // A dropped connection can hang instead of failing: after 8 seconds the lookup counts as failed.
  mode = "hang";
  timers.length = 0;
  run();
  await settle();
  assert.equal(ui.resultRank.textContent, LOADING, "still waiting");
  assert.equal(retryShown(), false);
  const limits = timers.filter((timer) => timer.ms === 8000);
  assert.equal(limits.length, 1, "the lookup sets one 8-second limit");
  limits[0].fn();
  await settle();
  assert.equal(ui.resultRank.textContent, FAILED, "a hanging lookup counts as failed");
  assert.equal(retryShown(), true, "and offers the retry");

  // An answer that comes after a newer lookup is dropped.
  timers.length = 0;
  run();
  const late = timers.find((timer) => timer.ms === 8000);
  mode = "ok";
  run({ score: 12345 });
  await settle();
  assert.equal(ui.resultRank.textContent, RANK_3);
  late.fn();
  await settle();
  assert.equal(ui.resultRank.textContent, RANK_3, "an older lookup giving up does not overwrite the newer rank");
  assert.equal(retryShown(), false, "nor bring the retry back");
  assert.equal(formShown(), true, "nor close the record form");

  // So is one that comes after the player left the result screen: no form, no focus, during the next run.
  mode = "hold";
  run({ score: 12345 });
  h.elements.get("#restartButton").handlers.click();
  assert.equal(ui.over.classList.contains("hidden"), true, "다시 도전 closes the result screen");
  let focused = 0;
  ui.scoreName.focus = () => focused++;
  mode = "ok";
  held.splice(0).forEach((resolve) => resolve());
  await settle();
  assert.equal(formShown(), false, "a late answer opens no form behind the new run");
  assert.equal(focused, 0, "and takes no keyboard focus from it");

  mode = "down";
  run();
  await settle();
  mode = "ok";
  run({ score: 0 });
  assert.equal(ui.resultScore.textContent, "0점");
  assert.equal(ui.resultRank.textContent, "0점 기록은 랭킹에 오르지 않습니다.");
  assert.equal(muted(), true, "a 0-point run has no rank");
  assert.equal(retryShown(), false, "nor anything to retry");
  console.log(
    "game over result tests passed: score headline, one line for turns, kills and reason, rank line gold only for a rank, a failed lookup said once with a retry that opens the record form, an 8-second limit, stale answers dropped",
  );
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
