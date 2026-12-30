import { EVENTS, on } from "../core/events.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { sceneLabel } from "../rules/rewind-log.js";
import { STATUS, announce } from "../rules/status.js";
import { fitBoard } from "./board-layout.js";
import { ui } from "./dom.js";
import { clearTouchTip } from "./pointer.js";
import { showResult } from "./result-screen.js";

export function beginDeathRewind() {
  if (!state.rewindHistory.length) {
    showResult();
    return;
  }
  clearTouchTip();
  state.phase = "rewind";
  state.rewind = { index: state.rewindHistory.length - 1 };
  announce(T("체크메이트까지의 전개를 되돌립니다.", "Look back at the moves that led to checkmate."), STATUS.rewind);
  showRewind(true);
  updateRewindControls();
}

// One diamond per remembered beat; the last one is the checkmate.
function updateRewindControls() {
  if (!state.rewind) return;
  const { index } = state.rewind;
  const total = state.rewindHistory.length;
  ui.rewindLabel.textContent = `${T("장면 ", "Scene ") + (index + 1)} / ${total}`;
  ui.rewindPrev.disabled = index <= 0;
  ui.rewindNext.disabled = index >= total - 1;
  ui.rewindDots.replaceChildren(
    ...state.rewindHistory.map((snapshot, i) => {
      const dot = document.createElement("button");
      dot.className = `rewind-dot${i === total - 1 ? " fatal" : ""}`;
      dot.setAttribute("role", "radio");
      dot.setAttribute("aria-checked", String(i === index));
      dot.setAttribute("aria-label", `${T("장면 ", "Scene ") + (i + 1)} · ${sceneLabel(snapshot)}`);
      dot.title = sceneLabel(snapshot);
      dot.addEventListener("click", () => stepRewind(i - state.rewind.index));
      return dot;
    }),
  );
}

function stepRewind(delta) {
  if (state.phase !== "rewind" || !state.rewind) return;
  state.rewind.index = Math.max(0, Math.min(state.rewindHistory.length - 1, state.rewind.index + delta));
  updateRewindControls();
}

// The rewind hides the HUD, so showing or hiding it changes the size of the board.
function showRewind(shown) {
  ui.rewindControls.classList.toggle("hidden", !shown);
  ui.app.classList.toggle("rewinding", shown);
  fitBoard();
}

export function initRewindControls() {
  on(EVENTS.runReset, () => showRewind(false));
  // The death replay steps with ← / →.
  document.addEventListener("keydown", (e) => {
    if (!state.running || state.phase !== "rewind" || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    stepRewind(e.key === "ArrowLeft" ? -1 : 1);
  });
  ui.rewindPrev.addEventListener("click", () => stepRewind(-1));
  ui.rewindNext.addEventListener("click", () => stepRewind(1));
  ui.rewindDone.addEventListener("click", showResult);
}
