import { START_PIECES } from "../core/pieces.js";
import { T } from "../core/text.js";
import * as PieceArt from "../render/piece-art.js";
import { startAuthority } from "./authority.js";
import { $ } from "./dom.js";
import { packet } from "./publish.js";
import { partnerSlot, room, send } from "./room.js";
import { pieceName, savePiece, savedPiece, validPiece } from "./start-pieces.js";

// Both players pick a start piece in the room, and the host starts once both are ready.
const NO_PICK = { piece: null, ready: false };
let picks = [];
let myPiece = savedPiece();
export const pickedPiece = () => myPiece;

export const waitingText = () =>
  room.host
    ? T("초대 코드를 친구에게 보내세요.", "Send the invite code to a friend.")
    : T("방에 접속하는 중입니다.", "Joining the room…");

function pickText(slot) {
  const { piece, ready } = picks[slot] || NO_PICK;
  if (slot !== room.slot && !room.peer) return T("참가 대기 중", "Not here yet");
  return (pieceName(piece) || T("고르는 중", "Choosing")) + (ready ? T(" · 준비 완료", " · Ready") : "");
}

function playerRow(slot) {
  const row = document.createElement("li");
  row.textContent = `P${slot + 1}${slot === room.slot ? T(" (나)", " (you)") : ""} · ${pickText(slot)}`;
  row.classList.toggle("ready", Boolean(picks[slot]?.ready));
  return row;
}

function statusText() {
  if (!room.peer) return waitingText();
  if (picks.every((pick) => pick?.ready)) return T("곧 시작합니다.", "Starting now.");
  return T("둘 다 준비하면 바로 시작합니다.", "Starts when you are both ready.");
}

function renderPicks() {
  const mine = picks[room.slot] || NO_PICK;
  $("#pickScreen").hidden = false;
  for (const button of $("#pickList").children) {
    button.setAttribute("aria-pressed", String(button.dataset.piece === mine.piece));
    button.disabled = Boolean(mine.ready);
  }
  $("#pickPlayers").replaceChildren(...[0, 1].map(playerRow));
  $("#pickReady").textContent = mine.ready ? T("준비 취소", "Cancel Ready") : T("준비", "Ready");
  $("#pickReady").disabled = !mine.piece || !room.peer;
  $("#pickStatus").textContent = statusText();
}

// Host only: shares the picks, or starts the run once both players are ready.
function picksChanged() {
  const { peer } = room;
  if (room.session) return;
  if (peer && picks.every((pick) => pick?.piece && pick.ready)) {
    startAuthority(picks.map((pick) => pick.piece));
    send("welcome", { to: peer, slot: partnerSlot(), snapshot: packet() });
    return;
  }
  if (peer) send("picks", { picks });
  renderPicks();
}

function shareMyPick() {
  picks[room.slot] = { piece: myPiece, ready: Boolean(picks[room.slot]?.ready) };
  if (room.host) picksChanged();
  else {
    send("pick", picks[room.slot]);
    renderPicks();
  }
}

export function startPicking() {
  picks = [0, 1].map((slot) => ({ ...NO_PICK, piece: slot === room.slot ? myPiece : null }));
  renderPicks();
}

// Host only: the partner arrived or left, so their pick starts over.
export function resetPartnerPick() {
  picks[partnerSlot()] = { ...NO_PICK };
  renderPicks();
}

export function invitePartner() {
  picks[partnerSlot()] = { ...NO_PICK };
  send("room", { to: room.peer, slot: partnerSlot(), picks });
  renderPicks();
}

export function receivePartnerPick({ piece, ready }) {
  picks[partnerSlot()] = { piece: validPiece(piece), ready: Boolean(ready && validPiece(piece)) };
  picksChanged();
}

// Guest only: the host's list; `joined` is the first one, which this player answers with their own pick.
export function receivePicks(received, joined = false) {
  if (joined) {
    picks = received;
    shareMyPick();
    return;
  }
  picks = [0, 1].map((slot) => (slot === room.slot ? picks[slot] : received[slot]));
  renderPicks();
}

function choiceButton({ piece, name, move, multiplier }) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pick-choice";
  button.dataset.piece = piece;
  const details = `<strong>${name}</strong><small>${move}</small><em>×${multiplier.toFixed(1)}</em>`;
  button.innerHTML = `<span class="pick-glyph">${PieceArt.icon(piece)}</span>${details}`;
  button.addEventListener("click", () => {
    myPiece = piece;
    savePiece(piece);
    shareMyPick();
  });
  return button;
}

export function initPicks() {
  $("#pickList").replaceChildren(...START_PIECES.map(choiceButton));
  $("#pickReady").addEventListener("click", () => {
    const mine = picks[room.slot];
    if (!mine?.piece) return;
    mine.ready = !mine.ready;
    shareMyPick();
  });
}
