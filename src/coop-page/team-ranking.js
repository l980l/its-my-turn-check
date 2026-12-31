import { leaderboardFunction } from "../net/supabase.js";
import { $ } from "./dom.js";
import { engines } from "./engines.js";
import { publish, ranking } from "./publish.js";
import { partnerSlot, room, send } from "./room.js";
import { finalScore } from "./start-pieces.js";

const callServer = (body) => leaderboardFunction(body, "랭킹 서버 오류");

// Retries with backoff while this device runs the game: a dropped connection
// or a waking server would otherwise cost the whole run its ranking.
export async function requestTicket(attempt = 0) {
  const { runId } = room;
  const stillPlaying = () =>
    room.runId === runId && room.host && ranking.ticket?.failed && room.session && room.session.flow().phase !== "over";
  try {
    const ticket = await callServer({ action: "start", mode: "coop" });
    if (room.runId === runId) ranking.ticket = { runId: ticket.runId, runToken: ticket.runToken };
  } catch (_) {
    if (room.runId !== runId) return;
    ranking.ticket = { failed: true };
    setTimeout(
      () => {
        if (stillPlaying()) requestTicket(attempt + 1);
      },
      Math.min(60000, 5000 * 2 ** attempt),
    );
  }
}

// The text goes to the partner too, so it is made in Korean and shown through I18n.record.
function showRankText(rankText) {
  ranking.rankText = rankText;
  publish();
}

async function submitScore() {
  const game = engines[0].snapshot();
  const { ticket, names } = ranking;
  ranking.ranked = true;
  showRankText("등록하는 중…");
  try {
    await callServer({
      action: "submit",
      runId: ticket.runId,
      runToken: ticket.runToken,
      score: finalScore(game),
      wave: game.world.wave,
      names: names.map((name, slot) => name || `P${slot + 1}`),
      pieces: game.players.map((player) => player.piece),
    });
    showRankText("2인 랭킹에 등록했습니다. 메인 화면 랭킹의 2인 탭에서 볼 수 있습니다.");
  } catch (error) {
    ranking.ranked = false;
    showRankText(`등록하지 못했습니다. ${error.message}`);
  }
}

// Waits for both names; a partner who left is listed as P1 or P2.
export function tryRank() {
  const { ticket, names } = ranking;
  const partnerHere = room.peer && !room.peerAway;
  const awaited = [0, 1].find((slot) => !names[slot] && (slot !== partnerSlot() || partnerHere));
  if (awaited != null) showRankText(`P${awaited + 1}의 이름을 기다리는 중…`);
  else if (!ticket || ticket.failed) showRankText("랭킹 서버에 연결하지 못해 등록할 수 없습니다.");
  else submitScore();
}

// Authority only: it collects both names after the run and submits the team score once.
export function setName(slot, name) {
  if (ranking.ranked || !room.session) return;
  ranking.names[slot] = name;
  tryRank();
}

export function initTeamRanking() {
  $("#rankForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#rankName").value.trim();
    if (!name || !room.remote) return;
    $("#rankSubmit").disabled = true;
    if (room.host) setName(room.slot, name);
    else send("rank-name", { name });
  });
}
