import { distance } from "./geometry.js";
import { party } from "./party.js";
import { state } from "./state.js";

// The board canvas in CSS pixels, and how far the player has slid the view.
export const view = {
  width: 0,
  height: 0,
  pixelRatio: 1,
  // Where the board canvas starts in #app pixels; the HUD owns the band above it.
  boardTop: 0,
  // How far above the bottom of #app it ends; on landscape phones the beat meter owns the band below it.
  boardBottom: 0,
  // Set on every resize, so cellSize() does not ask matchMedia for each cell it draws.
  landscapePhone: false,
  portraitPhone: false,
  // Board edges that chips and corner buttons cover.
  inset: { top: 0, bottom: 0, side: 0 },
  // Edge arrows slide the view without moving the piece. It belongs to this screen, not to the run,
  // so a partner's suggestion or a snapshot leaves it alone. It ends once the watched piece moves.
  peek: { x: 0, y: 0 },
  peekedFrom: "",
  peekSettlesAt: 0,
};

// Text and panels grow on large screens (ui-scale.js). Canvas overlays drawn
// at fixed pixel sizes multiply by this too.
export function uiScale() {
  return window.UiScale ? window.UiScale.value() : 1;
}

// The moves drawn on this screen: the partner's while they plan, otherwise your own.
export const shownMoves = () => (party.session?.hintMoves?.length ? party.session.hintMoves : state.moves);
const MIN_CELL = 34;

export function cellSize() {
  const base = Math.max(48, Math.min(76, Math.min(view.width, view.height) / 8.5));
  const reach = state.moveReach;
  // Persist the scale selected for the current move set through the move
  // animation; it is refreshed only when the next move set is generated.
  if (!(view.landscapePhone || view.portraitPhone) || !reach) return base;
  // Shrink the board so the moves fit, but never below a cell a finger can hit and an eye can
  // read. Moves that still fall outside are reached through the edge arrows (peekToward).
  // Portrait: with the board below the HUD, 56px a side keeps the outer moves clear of the chip row and the ⚙.
  // Landscape: the board already stops at the HUD and the meter, and the ⚙ sits right of the moves.
  const portraitMargin = view.boardTop ? 112 : 156;
  const margin = view.landscapePhone ? 0 : portraitMargin;
  const fit = (x, y) => Math.min((view.width - 28) / (x * 2 + 1.35), (view.height - margin) / (y * 2 + 1.35));
  // A landscape phone with browser bars has so little height that even a plain queen's three tiles need
  // smaller cells. Range beyond that does not shrink the cells further.
  const smallest = view.landscapePhone ? Math.max(MIN_CELL - 8, Math.min(MIN_CELL, fit(3, 3))) : MIN_CELL;
  return Math.max(smallest, Math.min(base, fit(reach.x, reach.y)));
}

export function cellToScreen(x, y) {
  const s = cellSize();
  return { x: view.width / 2 + (x - state.camera.x) * s, y: view.height / 2 + (y - state.camera.y) * s };
}

// The board area nothing covers, in canvas pixels.
export function openArea() {
  return {
    left: view.inset.side,
    right: view.width - view.inset.side,
    top: view.inset.top,
    bottom: view.height - view.inset.bottom,
  };
}

export function edgeMoveTargets() {
  if (state.phase !== "player") return [];
  const area = openArea();
  const reach = Math.min(18, cellSize() * 0.3);
  return shownMoves()
    .map((m) => {
      const q = cellToScreen(m.x, m.y);
      if (
        q.x >= area.left + reach &&
        q.x <= area.right - reach &&
        q.y >= area.top + reach &&
        q.y <= area.bottom - reach
      )
        return null;
      const dx = q.x - view.width / 2;
      const dy = q.y - view.height / 2;
      const fit = (d, low, high) => (d < 0 ? low : high) / Math.max(1, Math.abs(d));
      const scale = Math.min(
        fit(dx, view.width / 2 - area.left - 20, area.right - view.width / 2 - 20),
        fit(dy, view.height / 2 - area.top - 20, area.bottom - view.height / 2 - 20),
      );
      return { m, x: view.width / 2 + dx * scale, y: view.height / 2 + dy * scale, angle: Math.atan2(dy, dx) };
    })
    .filter(Boolean);
}

// Slides the view until the farthest move behind an edge arrow is on screen. Several moves can
// share one arrow, and a landing cell has to be seen before it is chosen.
export function peekToward(target) {
  const s = cellSize();
  const area = openArea();
  const from = (party.session && party.session.roster[party.session.focus]) || state.player;
  const far = edgeMoveTargets()
    .filter((other) => Math.hypot(other.x - target.x, other.y - target.y) < 30)
    .map((other) => other.m)
    .sort((a, b) => distance(b, from) - distance(a, from))[0];
  const shift = (d, low, high) => {
    if (d > high) return Math.ceil(d - high);
    return d < low ? Math.floor(d - low) : 0;
  };
  // Cells slide under the finger until the view settles; a second tap must not land on one.
  view.peekSettlesAt = performance.now() + 500;
  view.peekedFrom = `${from.x},${from.y}`;
  view.peek = {
    x: shift(far.x - from.x, (area.left - view.width / 2) / s + 0.6, (area.right - view.width / 2) / s - 0.6),
    y: shift(far.y - from.y, (area.top - view.height / 2) / s + 0.6, (area.bottom - view.height / 2) / s - 0.6),
  };
}
