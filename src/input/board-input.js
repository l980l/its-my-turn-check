import { EVENTS, on } from "../core/events.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { cellSize, edgeMoveTargets, peekToward, shownMoves, view } from "../core/viewport.js";
import { canvas } from "../render/canvas.js";
import { playerMove } from "../rules/player-move.js";
import { hoverInfoAt, traitBadgeAt } from "../ui/board-tooltip.js";
import { inspectEnemy } from "../ui/held-traits.js";
import { clearTouchTip, pointer } from "../ui/pointer.js";

export function tapBoard(e) {
  if (!boardOpen() || performance.now() < view.peekSettlesAt) return;
  const r = canvas.getBoundingClientRect();
  const s = cellSize();
  const tx = e.clientX - r.left;
  const ty = e.clientY - r.top;
  const x = Math.round((tx - view.width / 2) / s + state.camera.x);
  const y = Math.round((ty - view.height / 2) / s + state.camera.y);
  const m = shownMoves().find((m) => m.x === x && m.y === y);
  // An arrow can lie over the last visible cell. There the arrow wins: looking costs nothing, a
  // wrong move can end the run. Around it, the arrow only takes taps no move wants.
  const edge = edgeMoveTargets()
    .map((target) => ({ target, away: Math.hypot(target.x - tx, target.y - ty) }))
    .sort((a, b) => a.away - b.away)[0];
  if (edge?.away < (m ? 16 : 30)) {
    peekToward(edge.target);
    return;
  }
  if (m) {
    // Watching the partner plan: a tap on one of their moves suggests it.
    if (party.session && !party.session.interactive) party.session.request({ type: "hint", move: { x: m.x, y: m.y } });
    else playerMove(m);
    return;
  }
  const inspected = traitBadgeAt(tx, ty)?.enemy;
  if (inspected) inspectEnemy(inspected);
  // A tap on nothing brings the view back to the piece.
  else view.peek = { x: 0, y: 0 };
}

// Whose turn the board takes taps for; empty while it takes none.
function boardOpen() {
  if (!state.running) return "";
  const { session } = party;
  if (!session) return state.phase === "player" ? "own" : "";
  if (session.interactive) return "own";
  return session.hintMoves?.length ? "hint" : "";
}

// A finger acts when it lifts: held still for a moment it reads the board instead, showing what a
// mouse shows on hover. A cell with nothing to read still takes the move.
const HOLD_MS = 450;
let activePress = null;

function endPress() {
  clearTimeout(activePress?.timer);
  const ended = activePress;
  activePress = null;
  return ended;
}

function pointerDown(e) {
  clearTouchTip();
  pointer.point = null;
  if (e.pointerType !== "touch" && e.pointerType !== "pen") {
    tapBoard(e);
    return;
  }
  endPress();
  const bounds = canvas.getBoundingClientRect();
  const point = { x: e.clientX - bounds.left, y: e.clientY - bounds.top };
  const started = (activePress = { id: e.pointerId, clientX: e.clientX, clientY: e.clientY, turn: boardOpen() });
  started.timer = setTimeout(() => {
    if (activePress !== started || !state.running || !hoverInfoAt(point.x, point.y)) return;
    started.read = true;
    pointer.point = point;
    pointer.touchTip = true;
  }, HOLD_MS);
}

function pointerUp(e) {
  if (activePress?.id !== e.pointerId) return;
  const ended = endPress();
  // A press that began in another turn was aimed at a board that has changed since.
  if (
    !ended.read &&
    ended.turn === boardOpen() &&
    Math.hypot(e.clientX - ended.clientX, e.clientY - ended.clientY) < 16
  )
    tapBoard(e);
}

export function initBoardInput() {
  on(EVENTS.runReset, () => {
    view.peek = { x: 0, y: 0 };
    clearTouchTip();
  });
  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", endPress);
  canvas.addEventListener("contextmenu", (e) => {
    if (pointer.touchTip || activePress) e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    pointer.touchTip = false;
    const bounds = canvas.getBoundingClientRect();
    pointer.point = { x: e.clientX - bounds.left, y: e.clientY - bounds.top };
  });
  // Lifting a finger also "leaves" the canvas; its tip stays until the next touch.
  canvas.addEventListener("pointerleave", () => {
    if (!pointer.touchTip) pointer.point = null;
  });
}
