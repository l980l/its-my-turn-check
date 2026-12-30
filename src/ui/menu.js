import { startBgm } from "../audio/music.js";
import { party } from "../core/party.js";
import { START_PIECES } from "../core/pieces.js";
import { runOptions } from "../core/run-options.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { startVerifiedRun } from "../net/leaderboard-api.js";
import * as PieceArt from "../render/piece-art.js";
import { resetRun } from "../rules/run.js";
import { $, ui } from "./dom.js";
import { closeHeldTrait } from "./held-traits.js";
import { hideCombo } from "./hud.js";
import { closeRanking } from "./ranking-screen.js";
import { openTutorial } from "./tutorial.js";

// ⚙ → 메인 화면으로 asks once, because the run is lost.
export function askQuit(ask) {
  ui.quitAsk.classList.toggle("hidden", !ask);
  ui.quitButton.classList.toggle("hidden", ask || !state.running || Boolean(party.session));
}

function quitRun() {
  ui.soundPanel.classList.add("hidden");
  ui.upgrade.classList.add("hidden");
  ui.risk.classList.add("hidden");
  closeHeldTrait();
  hideCombo();
  returnToMenu();
}

function returnToMenu() {
  state.running = false;
  askQuit(false);
  state.dev = false;
  resetRun();
  closeRanking();
  ui.over.classList.add("hidden");
  ui.start.classList.remove("hidden");
}

let startPiece = START_PIECES.some((option) => option.piece === localStorage.getItem("its-my-turn-start-piece"))
  ? localStorage.getItem("its-my-turn-start-piece")
  : "queen";

export function openPieceSelect() {
  ui.pieceSelectList.replaceChildren(
    ...START_PIECES.map((option) => {
      const button = document.createElement("button");
      button.className = "piece-choice";
      button.dataset.piece = option.piece;
      button.setAttribute("aria-pressed", String(option.piece === startPiece));
      button.innerHTML = `<span class="piece-choice-glyph">${PieceArt.icon(option.piece)}</span><strong>${option.name}</strong><span class="piece-choice-move">${option.move}</span><span class="piece-choice-bonus">${T("점수", "Score")} ×${option.multiplier.toFixed(1)}</span>`;
      button.addEventListener("click", () => {
        startPiece = option.piece;
        localStorage.setItem("its-my-turn-start-piece", startPiece);
        ui.pieceSelect.classList.add("hidden");
        beginRun();
      });
      return button;
    }),
  );
  ui.pieceSelect.classList.remove("hidden");
}

function startRun() {
  resetRun();
  state.startPiece = startPiece;
  state.player.piece = startPiece;
  state.dev = ui.devToggle.checked && runOptions.devUnlocked;
  state.pre = runOptions.legacyPieces;
  state.lastDraw = 0;
  state.running = true;
  startVerifiedRun();
  startBgm();
}

function beginRun() {
  startRun();
  ui.soundPanel.classList.add("hidden"); // opened again, it locks the language for this run
  askQuit(false);
  ui.start.classList.add("hidden");
}

export function initMenu() {
  $("#startButton").addEventListener("click", () => {
    if (localStorage.getItem("its-my-turn-tutorial-seen")) openPieceSelect();
    else openTutorial(openPieceSelect);
  });
  $("#coopButton").addEventListener("click", () => {
    window.location.href = "coop.html";
  });
  $("#restartButton").addEventListener("click", () => {
    startRun();
    ui.over.classList.add("hidden");
  });
  ui.mainMenuButton.addEventListener("click", returnToMenu);
  $("#pieceSelectClose").addEventListener("click", () => ui.pieceSelect.classList.add("hidden"));
  ui.quitButton.addEventListener("click", () => {
    askQuit(true);
    $("#quitCancel").focus();
  });
  $("#quitCancel").addEventListener("click", () => {
    askQuit(false);
    ui.quitButton.focus();
  });
  $("#quitConfirm").addEventListener("click", quitRun);
}
