import { state } from "../core/state.js";
import { SUPABASE_HEADERS, SUPABASE_URL, leaderboardFunction } from "./supabase.js";

// The result screen's TOP 10 check; the ranking pages hold fewer rows on short screens.
const LEADERBOARD_TOP = 10;
export const LEADERBOARD_VIEW_LIMIT = 1000;
export const LEADERBOARD_STORE_LIMIT = 10000;
// v0.20.0 (start piece choice and score multipliers) went live with PR #29.
// Solo boards and rank checks count later records; earlier ones keep a 레거시 tab.
const LEADERBOARD_SINCE = "2026-11-11T15:48:55Z";

export function soloFilter(category = null) {
  if (category === "legacy") return `&created_at=lt.${LEADERBOARD_SINCE}`;
  return `&created_at=gte.${LEADERBOARD_SINCE}${category ? `&piece=eq.${category}` : ""}`;
}

export async function leaderboardRequest(path, { withTotal = false, ...options } = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: { ...SUPABASE_HEADERS, ...options.headers },
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || "랭킹 서버에 연결할 수 없습니다.");
  }
  const body = await response.text();
  const rows = body ? JSON.parse(body) : null;
  if (!withTotal) return rows;
  // With Prefer: count=exact the Content-Range header ends in the total, e.g. "0-9/37".
  const total = response.headers?.get("content-range")?.match(/\/(\d+)$/)?.[1];
  return { rows, total: total === undefined ? null : Number(total) };
}

export async function startVerifiedRun(attempt = 0) {
  if (!attempt) state.runTicket = null;
  const requestId = attempt ? state.runRequestId : ++state.runRequestId;
  try {
    const ticket = await leaderboardFunction({ action: "start" });
    if (state.runRequestId === requestId) state.runTicket = ticket;
  } catch (_) {
    if (state.runRequestId !== requestId) return;
    state.runTicket = { failed: true };
    // A dropped connection or a waking server would otherwise cost the whole
    // run its ranking, so keep retrying with backoff while the run lasts.
    setTimeout(
      () => {
        if (state.runRequestId === requestId && state.running && state.runTicket?.failed) startVerifiedRun(attempt + 1);
      },
      Math.min(60000, 5000 * 2 ** attempt),
    );
  }
}

export function isTopTenScore(score, rows) {
  return score > 0 && (rows.length < LEADERBOARD_TOP || score > rows[rows.length - 1].score);
}

// The overall solo TOP 10, whatever tab or page size the ranking screen shows.
export function leaderboardTopTen() {
  return leaderboardRequest(
    `leaderboard?select=score${soloFilter()}&order=score.desc,created_at.asc&limit=${LEADERBOARD_TOP}`,
  );
}

export async function leaderboardCutoff() {
  const rows = await leaderboardRequest(
    `leaderboard?select=score${soloFilter()}&order=score.desc,created_at.asc&offset=${
      LEADERBOARD_STORE_LIMIT - 1
    }&limit=1`,
  );
  return rows[0]?.score ?? null;
}

export async function leaderboardRank(score) {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/leaderboard?select=score${soloFilter()}&score=gt.${encodeURIComponent(score)}`,
    {
      headers: {
        ...SUPABASE_HEADERS,
        Prefer: "count=exact",
        Range: "0-0",
      },
    },
  );
  if (!response.ok) throw new Error("랭킹을 계산할 수 없습니다.");
  const total = response.headers.get("content-range")?.match(/\/(\d+)$/)?.[1];
  if (total === undefined) throw new Error("랭킹 수를 받지 못했습니다.");
  return Number(total) + 1;
}
