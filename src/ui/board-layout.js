import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { view } from "../core/viewport.js";
import { canvas, pen } from "../render/canvas.js";
import { drawScene } from "../render/scene.js";
import { ui } from "./dom.js";

function resizeCanvas() {
  view.pixelRatio = Math.min(devicePixelRatio || 1, 2);
  const r = canvas.getBoundingClientRect();
  const gap = matchMedia("(max-width:560px)").matches ? Math.max(0, Math.min(24, (screen.width - r.width) / 2)) : 0;
  document.documentElement.style.setProperty("--mobile-center-offset", `${gap}px`);
  view.width = r.width;
  view.height = r.height;
  canvas.width = view.width * view.pixelRatio;
  canvas.height = view.height * view.pixelRatio;
  pen.setTransform(view.pixelRatio, 0, 0, view.pixelRatio, 0, 0);
  state.lastDraw = 0; // resizing cleared the board: draw it in this very frame
}

// The board starts just below the HUD, so no cell, piece or edge marker is drawn
// (or tapped) under it, and the player is centred in the space that is left.
// Rewind and the co-op replay hide the HUD and get the whole screen back.
// A landscape phone is too short for a queen's 7 rows at full size, so there the board also
// ends above the beat meter and size() shrinks the cells to fit between the two bands.
const LANDSCAPE_PHONE = "(max-height: 519px) and (min-width: 561px)";
const PORTRAIT_PHONE = "(max-width:560px)";

// How much the HUD takes at the top and, on a landscape phone, the beat meter at the bottom.
function measureBands(app) {
  const bar = ui.xpProgress.getBoundingClientRect();
  const hidden = ui.app.classList.contains("rewinding") || !bar.height;
  const top = hidden ? 0 : Math.max(0, Math.round(bar.top + bar.height - app.top + 6));
  // A view this short (a co-op DEV split on a phone) would keep almost no board, so its HUD floats over the board as before.
  if (!top || top > app.height * 0.4) return { top: 0, bottom: 0 };
  const meter = ui.meterTrack.getBoundingClientRect();
  const ends = meter.height && view.landscapePhone;
  return { top, bottom: ends ? Math.max(0, Math.round(app.bottom - meter.top + 6)) : 0 };
}

// The parts of the board that chips and corner buttons cover: moves there count as off-screen.
function measureInset() {
  if (view.landscapePhone) return { bottom: 0, side: 62 };
  if (view.portraitPhone) return { bottom: 62, side: 0 };
  return { bottom: party.session ? 66 : 38, side: 0 };
}

function chipsHeight(app) {
  const chips = view.portraitPhone && ui.statusChips.children.length ? ui.statusChips.getBoundingClientRect() : null;
  return chips?.height ? Math.max(0, chips.top + chips.height - app.top - view.boardTop) : 0;
}

export function fitBoard(force = false) {
  const app = ui.app.getBoundingClientRect();
  view.landscapePhone = matchMedia(LANDSCAPE_PHONE).matches;
  view.portraitPhone = matchMedia(PORTRAIT_PHONE).matches;
  const { top, bottom } = measureBands(app);
  if (top !== view.boardTop || bottom !== view.boardBottom) {
    view.boardTop = top;
    view.boardBottom = bottom;
    canvas.style.setProperty("--board-top", `${top}px`);
    canvas.style.setProperty("--board-bottom", `${bottom}px`);
  }
  Object.assign(view.inset, measureInset(), { top: chipsHeight(app) });
  const r = canvas.getBoundingClientRect();
  if (force || r.width !== view.width || r.height !== view.height) resizeCanvas();
}

export function initBoardLayout() {
  addEventListener("resize", () => fitBoard(true));
  // Status chips, web fonts and the UI size all change the HUD's height. This runs after the frame
  // was drawn and resizing clears the canvas, so draw again or the board is blank for one frame.
  if (typeof ResizeObserver === "function")
    new ResizeObserver(() => {
      fitBoard();
      drawScene();
    }).observe(ui.xpProgress.closest(".hud"));
}
