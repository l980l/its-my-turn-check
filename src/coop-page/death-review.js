import { I18n, T } from "../core/text.js";
import { $ } from "./dom.js";
import { openReplayEngine, suspendReplay } from "./engines.js";
import { room, viewer } from "./room.js";

let deathNotified = [false, false];
let reviewSlot = 0;
let reviewIndex = 0;

// The host's records arrive in Korean; each player reads them in their own language.
const deathText = (player) => I18n.record(player.deathReason || "적에게 잡혔습니다.");

function closeDeathDialogs() {
  for (const dialog of [$("#deathDialog"), $("#replayDialog")]) if (dialog.open) dialog.close();
}

export function resetReviews() {
  room.replays = [null, null];
  deathNotified = [false, false];
  closeDeathDialogs();
  suspendReplay();
  for (const slot of [0, 1]) $(`#endReview${slot}`).disabled = true;
}

function announceDeath(slot, player) {
  deathNotified[slot] = true;
  reviewSlot = slot;
  $("#deathTitle").textContent = `P${slot + 1} · CHECKMATE`;
  $("#deathReason").textContent = deathText(player);
  if (!$("#deathDialog").open) $("#deathDialog").showModal();
}

export function updateDeaths() {
  const { remote, replays } = room;
  for (const slot of [0, 1]) $(`#endReview${slot}`).disabled = !replays[slot];
  if (!remote) return;
  const { players } = remote.game;
  const view = viewer();
  const alive = Boolean(players[view]?.alive);
  $("#endDeaths").textContent = players
    .flatMap((player, slot) => (player.alive ? [] : `P${slot + 1} · ${deathText(player)}`))
    .join("\n");
  $("#reviewDeathButton").hidden = alive;
  $("#reviewDeathButton").disabled = !replays[view];
  if (!players.some((player) => player.alive) || remote.flow.phase === "over") {
    if ($("#deathDialog").open) $("#deathDialog").close();
    return;
  }
  if (alive && deathNotified[view]) {
    // Revived by the ally: close the death views so the player can move again.
    deathNotified[view] = false;
    closeDeathDialogs();
  }
  if (!alive && !deathNotified[view]) announceDeath(view, players[view]);
  $("#deathReview").disabled = !replays[view];
}

async function renderReview() {
  const engine = await openReplayEngine();
  const record = room.replays[reviewSlot];
  if (!record || !$("#replayDialog").open) return;
  const frame = record.frames[reviewIndex];
  engine.replay(frame.game, reviewSlot);
  $("#replayLabel").textContent = `${reviewIndex + 1} / ${record.frames.length} · ${I18n.record(frame.label)}`;
  $("#replayPrev").disabled = reviewIndex === 0;
  $("#replayNext").disabled = reviewIndex === record.frames.length - 1;
}

function openReview(slot) {
  const record = room.replays[slot];
  if (!record?.frames.length) return;
  reviewSlot = slot;
  reviewIndex = record.frames.length - 1;
  if ($("#deathDialog").open) $("#deathDialog").close();
  $("#replayTitle").textContent = `P${slot + 1}${T(" · 사망 직전 10수", " · Last 10 moves")}`;
  $("#replayReason").textContent =
    I18n.record(record.reason) +
    T(
      ` · ${record.wave}턴\n청록 실선: 플레이어 이동 · 붉은 점선: 적 이동 · ×: 사망 위치`,
      ` · Turn ${record.wave}\nCyan: player moves · Red dashes: enemy moves · ×: death`,
    );
  if (!$("#replayDialog").open) $("#replayDialog").showModal();
  renderReview();
}

function step(by) {
  const last = room.replays[reviewSlot].frames.length - 1;
  reviewIndex = Math.max(0, Math.min(last, reviewIndex + by));
  renderReview();
}

export function initDeathReview() {
  for (const slot of [0, 1]) $(`#endReview${slot}`).addEventListener("click", () => openReview(slot));
  for (const id of ["#deathReview", "#reviewDeathButton"]) $(id).addEventListener("click", () => openReview(viewer()));
  $("#deathSpectate").addEventListener("click", () => $("#deathDialog").close());
  $("#replayPrev").addEventListener("click", () => step(-1));
  $("#replayNext").addEventListener("click", () => step(1));
  $("#replayClose").addEventListener("click", () => $("#replayDialog").close());
  $("#replayDialog").addEventListener("close", suspendReplay);
}
