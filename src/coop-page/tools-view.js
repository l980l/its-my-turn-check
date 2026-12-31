import { T } from "../core/text.js";
import { $, setPressed } from "./dom.js";
import { engines } from "./engines.js";
import { cameraViews, room, viewer } from "./room.js";

// Online AUTO is a developer tool: only after the DEV password (same tab, see src/dev/dev-access.js),
// and even then hidden until the connection badge is tapped 5 times within a second.
export function isDevUnlocked() {
  try {
    return sessionStorage.getItem("its-my-turn-dev-unlocked") === "1";
  } catch (_) {
    return false;
  }
}

const onOff = (on) => (on ? "ON" : "OFF");

function updateCameraButton() {
  const view = viewer();
  const state = cameraViews[view];
  const label = state?.focus === view ? T("동료 보기", "Partner view") : T("내 기물 보기", "My view");
  const owner = room.localDev ? `P${view + 1}${T(" 시점 · ", " screen · ")}` : "";
  $("#cameraButton").disabled = !state?.canToggle;
  $("#cameraButton").textContent = label;
  $("#cameraButton").setAttribute("aria-label", owner + label);
}

export function updateTools() {
  const { auto, autos, controlled, localDev, paused } = room;
  const both = autos.every(Boolean);
  updateCameraButton();
  $("#devTools").hidden = !localDev;
  $("#autoButton").hidden = localDev || !isDevUnlocked() || !room.devShown;
  $("#copyButton").hidden = localDev;
  setPressed("#autoButton", auto, `AUTO ${onOff(auto)}`);
  setPressed("#devAutoBoth", both, `AUTO BOTH ${onOff(both)}`);
  autos.forEach((on, slot) => setPressed(`#devAuto${slot}`, on, `P${slot + 1} AUTO ${onOff(on)}`));
  setPressed("#devPause", paused, paused ? T("재개", "Resume") : T("일시정지", "Pause"));
  $("#devSpeed").textContent = `SPEED ×${room.speed}`;
  $("#devPlayer").textContent = T("조작 P", "Control P") + (controlled + 1);
  $("#devPiece").textContent =
    T("기물 ", "Piece ") + (engines[0]?.players()[controlled]?.piece || "pawn").toUpperCase();
}
