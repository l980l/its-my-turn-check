import { PIECE_GLYPHS, PIECE_NAMES, START_PIECES } from "../core/pieces.js";
import { T } from "../core/text.js";
import { LEADERBOARD_VIEW_LIMIT, leaderboardRequest, soloFilter } from "../net/leaderboard-api.js";
import { ui } from "./dom.js";

// Keep in sync with the .leaderboard-panel --rows media queries in styles/ranking.css.
const LEADERBOARD_COMPACT_QUERY = "(max-height: 799px)";
const LEADERBOARD_TIGHT_QUERY = "(max-height: 519px)";
let leaderboardPage = 0;
// Two-player runs rank on their own board (coop_leaderboard) with both names.
let leaderboardMode = "solo";
// Solo category tab: null is the overall board, a start piece, or "legacy".
let leaderboardPiece = null;

function leaderboardPageSize() {
  if (matchMedia(LEADERBOARD_TIGHT_QUERY).matches) return 3;
  return matchMedia(LEADERBOARD_COMPACT_QUERY).matches ? 5 : 10;
}

// Older records predate the piece column and show the name alone.
function leaderboardName(name, piece) {
  const wrap = document.createElement("span");
  if (PIECE_GLYPHS[piece]) {
    const icon = document.createElement("span");
    icon.className = "leaderboard-piece";
    icon.textContent = `${PIECE_GLYPHS[piece]}\uFE0E`;
    icon.title = PIECE_NAMES[piece];
    icon.setAttribute("aria-label", PIECE_NAMES[piece]);
    wrap.append(icon);
  }
  wrap.append(name);
  return wrap;
}

function leaderboardDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

// Loading, empty and error notes sit in the middle of the list.
function showLeaderboardNote(text) {
  const note = document.createElement("p");
  note.className = "leaderboard-empty";
  note.textContent = text;
  ui.leaderboardList.replaceChildren(note);
}

function renderLeaderboard(rows, offset = 0) {
  ui.leaderboardList.textContent = "";
  if (!rows.length) {
    showLeaderboardNote(
      T("기록이 아직 없습니다.\n첫 번째 기록을 남겨보세요.", "No scores yet.\nBe the first to set one."),
    );
    return;
  }
  rows.forEach((row, index) => {
    const item = document.createElement("div");
    const rank = document.createElement("span");
    const name = document.createElement("strong");
    const score = document.createElement("span");
    item.className = "leaderboard-row";
    rank.className = "leaderboard-rank";
    name.className = "leaderboard-name";
    score.className = "leaderboard-score";
    rank.textContent = String(offset + index + 1).padStart(2, "0");
    if (leaderboardMode === "coop")
      name.append(leaderboardName(row.name1, row.piece1), " & ", leaderboardName(row.name2, row.piece2));
    else name.append(leaderboardName(row.name, row.piece));
    score.textContent = Number(row.score).toLocaleString() + T("점", " pts");
    const date = document.createElement("small");
    date.className = "leaderboard-date";
    date.textContent = leaderboardDate(row.created_at);
    score.appendChild(date);
    item.append(rank, name, score);
    if (row.message) {
      const message = document.createElement("span");
      message.className = "leaderboard-message";
      message.textContent = row.message;
      // Messages are clipped to one line so every row keeps the same height.
      message.title = row.message;
      item.appendChild(message);
    }
    ui.leaderboardList.appendChild(item);
  });
}

function updateLeaderboardPager(rows, total, size) {
  // Without a total (count header missing) fall back to the full TOP 1,000 range.
  const maxPage =
    total === null
      ? LEADERBOARD_VIEW_LIMIT / size - 1
      : Math.max(0, Math.ceil(Math.min(total, LEADERBOARD_VIEW_LIMIT) / size) - 1);
  ui.rankingPage.textContent = `${leaderboardPage + 1} / ${maxPage + 1}`;
  ui.rankingPrev.disabled = leaderboardPage === 0;
  ui.rankingNext.disabled = leaderboardPage === maxPage || rows.length < size;
}

export async function loadLeaderboard(page = 0) {
  const size = leaderboardPageSize();
  leaderboardPage = Math.max(0, Math.min(LEADERBOARD_VIEW_LIMIT / size - 1, page));
  showLeaderboardNote(T("기록을 불러오는 중…", "Loading scores…"));
  ui.rankingPrev.disabled = true;
  ui.rankingNext.disabled = true;
  try {
    const mode = leaderboardMode;
    const piece = mode === "solo" ? leaderboardPiece : null;
    const { rows, total } = await leaderboardRequest(
      `${
        mode === "coop"
          ? "coop_leaderboard?select=name1,name2,piece1,piece2,score,wave,created_at"
          : `leaderboard?select=name,piece,score,message,created_at${soloFilter(piece)}`
      }&order=score.desc,created_at.asc&limit=${size}&offset=${leaderboardPage * size}`,
      { withTotal: true, headers: { Prefer: "count=exact" } },
    );
    if (mode !== leaderboardMode || piece !== (mode === "solo" ? leaderboardPiece : null)) return rows;
    renderLeaderboard(rows, leaderboardPage * size);
    updateLeaderboardPager(rows, total, size);
    return rows;
  } catch (error) {
    showLeaderboardNote(
      T(
        "랭킹을 불러오지 못했습니다.\n잠시 후 다시 시도해주세요.",
        "Couldn’t load the ranking.\nPlease try again later.",
      ),
    );
    throw error;
  }
}

// One tab strip: 종합 (null), a tab per start piece, 레거시, then the 2인 board.
function selectRankingTab(tab) {
  leaderboardMode = tab === "coop" ? "coop" : "solo";
  leaderboardPiece = tab === "coop" ? null : tab;
  for (const button of ui.rankingTabs.children)
    button.setAttribute("aria-selected", String((button.dataset.category || null) === tab));
}

const TAB_LABELS = { all: T("종합", "All"), legacy: T("레거시", "Legacy"), coop: T("2인", "2P") };

function renderRankingTabs() {
  ui.rankingTabs.replaceChildren(
    ...[null, ...START_PIECES.map((option) => option.piece), "legacy", "coop"].map((tab) => {
      const button = document.createElement("button");
      button.className = "leaderboard-tab";
      button.setAttribute("role", "tab");
      if (tab) button.dataset.category = tab;
      if (PIECE_GLYPHS[tab]) {
        button.innerHTML = `<span class="leaderboard-piece" aria-hidden="true">${PIECE_GLYPHS[tab]}\uFE0E</span><span class="leaderboard-tab-name">${PIECE_NAMES[tab]}</span>`;
        button.setAttribute("aria-label", PIECE_NAMES[tab]);
      } else button.textContent = TAB_LABELS[tab ?? "all"];
      button.addEventListener("click", () => {
        if ((leaderboardMode === "coop" ? "coop" : leaderboardPiece) === tab) return;
        selectRankingTab(tab);
        loadLeaderboard(0).catch(() => {});
      });
      return button;
    }),
  );
  selectRankingTab(null);
}

async function openRanking() {
  selectRankingTab(null);
  ui.ranking.classList.remove("hidden");
  try {
    await loadLeaderboard(0);
  } catch (_) {}
}

export function closeRanking() {
  ui.ranking.classList.add("hidden");
}

export function initRankingScreen() {
  renderRankingTabs();
  // Crossing a compact height changes the page size, so reload the open board from its first page.
  for (const query of [LEADERBOARD_COMPACT_QUERY, LEADERBOARD_TIGHT_QUERY])
    matchMedia(query).addEventListener?.("change", () => {
      if (!ui.ranking.classList.contains("hidden")) loadLeaderboard(0).catch(() => {});
    });
  ui.rankingButton.addEventListener("click", openRanking);
  ui.gameOverRanking.addEventListener("click", openRanking);
  ui.rankingClose.addEventListener("click", closeRanking);
  ui.rankingPrev.addEventListener("click", () => loadLeaderboard(leaderboardPage - 1).catch(() => {}));
  ui.rankingNext.addEventListener("click", () => loadLeaderboard(leaderboardPage + 1).catch(() => {}));
}
