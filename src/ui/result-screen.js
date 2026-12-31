import { state } from "../core/state.js";
import { I18n, T, units } from "../core/text.js";
import {
  LEADERBOARD_STORE_LIMIT,
  isTopTenScore,
  leaderboardCutoff,
  leaderboardRank,
  leaderboardTopTen,
} from "../net/leaderboard-api.js";
import { leaderboardFunction } from "../net/supabase.js";
import { scoreMultiplier } from "../rules/progress.js";
import { fitBoard } from "./board-layout.js";
import { ui } from "./dom.js";
import { askQuit } from "./menu.js";
import { loadLeaderboard } from "./ranking-screen.js";

// The rank line is gold when it reports a rank, and muted while loading, for a 0-point run or an error.
function rankLine(text, muted) {
  ui.resultRank.textContent = text;
  ui.resultRank.classList.toggle("muted", muted);
}

// A dropped connection can leave the lookup hanging instead of failing. After this long it
// counts as failed, so the retry button shows instead of "확인하는 중…" staying for good.
const RANK_LOOKUP_TIMEOUT = 8000;
let scoreOffer = 0;

function rankText(rank) {
  if (!rank) return T("현재 점수의 순위를 불러오지 못했습니다.", "Couldn’t load your rank.");
  if (rank > LEADERBOARD_STORE_LIMIT) return T("현재 점수 기준 TOP 10,000 밖", "Outside the TOP 10,000");
  return T(`현재 점수 기준 예상 ${rank.toLocaleString()}위`, `Estimated rank #${rank.toLocaleString()}`);
}

function openScoreForm(topTen) {
  state.scoreSubmissionTopTen = topTen;
  ui.scoreSubmit.classList.remove("hidden");
  ui.scoreSubmitTitle.textContent = topTen
    ? T("TOP 10 달성!", "You made the TOP 10!")
    : T("TOP 10,000 진입!", "You made the TOP 10,000!");
  ui.scoreSubmitIntro.textContent = topTen
    ? T("이 기록을 남기고 한 줄 소감을 적어주세요.", "Save this score and leave a short message.")
    : T("이 기록을 글로벌 랭킹에 남겨주세요.", "Save this score to the global ranking.");
  ui.scoreMessage.disabled = !topTen;
  ui.scoreMessage.placeholder = topTen
    ? T("한 줄 소감 (선택, 최대 120자)", "Short message (optional, up to 120 characters)")
    : T("한 줄 소감은 TOP 10만 작성할 수 있습니다.", "Only TOP 10 scores can leave a message.");
  ui.scoreStatus.textContent = "";
  ui.scoreName.focus();
}

export async function offerScoreSubmission(score) {
  const call = ++scoreOffer;
  // A newer lookup, or leaving the result screen, makes this answer stale.
  const stale = () => call !== scoreOffer || ui.over.classList.contains("hidden");
  ui.scoreSubmit.classList.add("hidden");
  ui.rankRetry.classList.add("hidden");
  // A 0-point run can never be recorded, so skip the rank estimate ("예상 2위" next to "TOP 10,000 밖").
  if (!(score > 0)) {
    rankLine(T("0점 기록은 랭킹에 오르지 않습니다.", "A score of 0 isn’t ranked."), true);
    ui.scoreStatus.textContent = T(
      "적을 잡아 점수를 얻고 다시 도전해보세요.",
      "Kill enemies to score points, then try again.",
    );
    return;
  }
  rankLine(T("현재 점수의 순위를 계산하는 중…", "Checking your rank…"), true);
  ui.scoreStatus.textContent = T("글로벌 랭킹을 확인하는 중…", "Checking the global ranking…");
  let timer;
  try {
    const [rows, cutoff, rank] = await Promise.race([
      Promise.all([leaderboardTopTen(), leaderboardCutoff(), leaderboardRank(score).catch(() => null)]),
      new Promise((_, reject) => (timer = setTimeout(() => reject(new Error("timeout")), RANK_LOOKUP_TIMEOUT))),
    ]);
    const topTen = isTopTenScore(score, rows);
    const qualifies = score > 0 && (cutoff === null || score > cutoff);
    if (stale()) return;
    rankLine(rankText(rank), !rank);
    if (qualifies) openScoreForm(topTen);
    else
      ui.scoreStatus.textContent = T(
        "이번 기록은 TOP 10,000 밖입니다. 다시 도전해보세요.",
        "This score didn’t make the TOP 10,000. Try again.",
      );
  } catch (_) {
    if (stale()) return;
    // Without the lookup the record form never opens, so offer another try.
    rankLine(rankText(null), true);
    ui.scoreStatus.textContent = "";
    ui.rankRetry.classList.remove("hidden");
  } finally {
    clearTimeout(timer);
  }
}

const LAST_SUBMIT_KEY = "its-my-turn-last-score-submit";
const SUBMIT_INTERVAL = 15000;
// Why the server refused a score, by the words in its message.
const SUBMIT_FAILURES = [
  {
    words: ["verified time limit"],
    text: T(
      "너무 빠른 플레이로 점수 검증 한도를 넘었습니다. 잠시 뒤 다시 시도하거나 다음 판에서 등록해주세요.",
      "This score came too fast to verify. Try again shortly, or submit your next run.",
    ),
  },
  {
    words: ["expired", "already"],
    text: T(
      "이 게임 기록의 제출 시간이 만료됐습니다. 새 게임에서 다시 도전해주세요.",
      "The time to submit this run has passed. Please try again in a new game.",
    ),
  },
  {
    words: ["not verified", "run token"],
    text: T(
      "게임 기록 검증에 실패했습니다. 새 게임에서 다시 도전해주세요.",
      "This run couldn’t be verified. Please try again in a new game.",
    ),
  },
];

function failureText(error) {
  const reason = error instanceof Error ? error.message : "";
  const known = SUBMIT_FAILURES.find(({ words }) => words.some((word) => reason.includes(word)));
  return (
    known?.text ||
    T("기록 등록에 실패했습니다. 잠시 후 다시 시도해주세요.", "Couldn’t submit your score. Please try again later.")
  );
}

// Why this score cannot be sent right now, or an empty string.
function submitBlocker() {
  if (!state.runTicket || state.runTicket.failed)
    return T(
      "검증된 게임 기록을 준비하지 못했습니다. 새 게임으로 다시 도전해주세요.",
      "This run couldn’t be verified. Please try again in a new game.",
    );
  if (Date.now() - Number(localStorage.getItem(LAST_SUBMIT_KEY) || 0) < SUBMIT_INTERVAL)
    return T("기록 등록은 잠시 후 다시 시도해주세요.", "Please wait a moment before submitting again.");
  return "";
}

export async function submitScore() {
  const name = ui.scoreName.value.trim();
  const message = state.scoreSubmissionTopTen ? ui.scoreMessage.value.trim() : "";
  const score = state.finalScore;
  if (!name) {
    ui.scoreStatus.textContent = T("닉네임을 입력해주세요.", "Enter a nickname.");
    ui.scoreName.focus();
    return;
  }
  if (!Number.isInteger(score) || score <= 0) return;
  const blocker = submitBlocker();
  if (blocker) {
    ui.scoreStatus.textContent = blocker;
    return;
  }
  ui.scoreButton.disabled = true;
  ui.scoreStatus.textContent = T("기록을 남기는 중…", "Submitting…");
  const { runId, runToken } = state.runTicket;
  const piece = state.startPiece || state.player.piece;
  try {
    await leaderboardFunction({ action: "submit", runId, runToken, name, piece, score, message });
    localStorage.setItem(LAST_SUBMIT_KEY, String(Date.now()));
    ui.scoreSubmit.classList.add("hidden");
    ui.scoreStatus.textContent = T(
      "기록을 남겼습니다! GLOBAL RANKING에서 확인하세요.",
      "Score submitted! See it in GLOBAL RANKING.",
    );
    loadLeaderboard().catch(() => {});
  } catch (error) {
    ui.scoreStatus.textContent = failureText(error);
  } finally {
    ui.scoreButton.disabled = false;
  }
}

export function showResult() {
  state.running = false;
  askQuit(false);
  ui.rewindControls.classList.add("hidden");
  ui.app.classList.remove("rewinding");
  fitBoard();
  const multiplier = scoreMultiplier();
  state.finalScore = Math.round(state.score * multiplier);
  // The score is the headline; one line below says how the run went.
  ui.resultScore.textContent = state.finalScore.toLocaleString() + T("점", " pts");
  ui.result.textContent = [
    multiplier !== 1 && `${state.score.toLocaleString() + T("점", " pts")} × ${multiplier.toFixed(1)}`,
    T(`${state.wave}턴`, units(state.wave, "turn")),
    T(`${state.kills}개 처치`, units(state.kills, "kill")),
    I18n.record(state.deathReason || "적 기물에게 잡힘"),
  ]
    .filter(Boolean)
    .join(" · ");
  ui.scoreSubmit.classList.add("hidden");
  ui.scoreName.value = localStorage.getItem("its-my-turn-ranking-name") || "";
  ui.scoreMessage.value = "";
  ui.scoreStatus.textContent = "";
  ui.over.classList.remove("hidden");
  offerScoreSubmission(state.finalScore);
}

export function initResultScreen() {
  ui.scoreButton.addEventListener("click", () => {
    localStorage.setItem("its-my-turn-ranking-name", ui.scoreName.value.trim());
    submitScore();
  });
  // The button hides while it loads, which drops keyboard focus; give it back if the retry fails too.
  ui.rankRetry.addEventListener("click", async () => {
    await offerScoreSubmission(state.finalScore);
    if (!ui.rankRetry.classList.contains("hidden")) ui.rankRetry.focus();
  });
}
