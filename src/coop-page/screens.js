import { T } from "../core/text.js";
import { $ } from "./dom.js";
import { enginesReady, engines, frames } from "./engines.js";
import { room } from "./room.js";

export const lobby = $("#lobby");
export const gameScreen = $("#gameScreen");
export const endScreen = $("#endScreen");
const lobbyDialogs = [$("#joinDialog"), $("#helpDialog")];

// Chat, room code, connection and leaving live in one panel, so nothing but two corner buttons sits on the board.
function openPanel(open) {
  $("#roomPanel").hidden = !open;
  $("#menuButton").setAttribute("aria-expanded", String(open));
}

export function closeLobbyDialogs() {
  for (const dialog of lobbyDialogs) if (dialog.open) dialog.close();
}

export function showScreen(which) {
  for (const screen of [lobby, gameScreen, endScreen])
    screen.classList.toggle("hidden", screen !== which && !(screen === gameScreen && which === endScreen));
  $("#coopApp").dataset.screen = which.id;
  openPanel(false);
  $("#devRestartEnd").hidden = !room.localDev;
  closeLobbyDialogs();
}

export async function enterGame() {
  showScreen(gameScreen);
  await enginesReady();
  engines[0].audio();
}

// The local test shows both players' boards side by side.
export function showBothBoards(both) {
  $("#coopApp").dataset.dev = String(both);
  $("#boardViews").classList.toggle("split", both);
}

export function lobbyStatus(message) {
  $("#lobbyStatus").textContent = message;
  if ($("#joinDialog").open) $("#joinStatus").textContent = message;
}

function copyRoomCode({ currentTarget: button }) {
  navigator.clipboard
    ?.writeText(room.code)
    .then(() => {
      button.textContent = "COPIED";
      setTimeout(() => {
        button.textContent = "COPY";
      }, 1500);
    })
    .catch(() => {});
}

function closeOnBackdrop(dialog) {
  dialog.addEventListener("click", ({ target, clientX: x, clientY: y }) => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (target === dialog && (x < left || x > right || y < top || y > bottom)) dialog.close();
  });
}

// `onHost` opens a new room, `onJoin(code)` enters one.
export function initScreens({ onHost, onJoin, isDevUnlocked }) {
  $("#hostButton").addEventListener("click", onHost);
  $("#openJoinButton").addEventListener("click", () => {
    closeLobbyDialogs();
    $("#joinStatus").textContent = "";
    $("#joinDialog").showModal();
    $("#roomInput").focus();
    $("#roomInput").select();
  });
  $("#joinForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const code = $("#roomInput").value.trim().toUpperCase();
    if (/^[A-Z2-9]{6}$/.test(code)) onJoin(code);
    else $("#joinStatus").textContent = T("6자리 초대 코드를 입력하세요.", "Enter the 6-character invite code.");
  });
  $("#howToPlayButton").addEventListener("click", () => {
    closeLobbyDialogs();
    $("#helpDev").hidden = !isDevUnlocked();
    $("#helpDialog").showModal();
  });
  $("#joinClose").addEventListener("click", () => $("#joinDialog").close());
  $("#helpClose").addEventListener("click", () => $("#helpDialog").close());
  lobbyDialogs.forEach(closeOnBackdrop);
  $("#menuButton").addEventListener("click", () => {
    const open = $("#roomPanel").hidden;
    openPanel(open);
    if (open && matchMedia("(hover: hover)").matches) $("#chatInput").focus();
  });
  addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || $("#roomPanel").hidden) return;
    openPanel(false);
    $("#menuButton").focus();
  });
  // Tapping the board moves focus into its frame: get the panel out of the way.
  addEventListener("blur", () => {
    if (frames.includes(document.activeElement)) openPanel(false);
  });
  // The picker covers the room panel, so it repeats the room code with its own COPY.
  for (const id of ["#copyButton", "#pickCopy"]) $(id).addEventListener("click", copyRoomCode);
}
