import { CELL_DARK, CELL_LIGHT } from "../core/palette.js";
import { state } from "../core/state.js";
import { cellToScreen, view } from "../core/viewport.js";
import { canvas, pen } from "./canvas.js";

const backdrop = { last: "", key: "", canvas: null };

// The grid and its light only change when the camera or the piece moves. Once they rest they are
// painted into a canvas of their own and copied, instead of painting every cell on every frame.
export function drawBackdrop(s) {
  const key = [
    view.width,
    view.height,
    view.pixelRatio,
    s,
    state.camera.x,
    state.camera.y,
    state.player?.x,
    state.player?.y,
  ].join("|");
  const resting = key === backdrop.last;
  backdrop.last = key;
  if (!resting) {
    drawBoardGrid(pen, s);
    drawBoardLight(pen);
    return;
  }
  if (backdrop.key !== key) {
    backdrop.canvas ||= document.createElement("canvas");
    backdrop.canvas.width = canvas.width;
    backdrop.canvas.height = canvas.height;
    const ctx = backdrop.canvas.getContext("2d");
    ctx.setTransform(view.pixelRatio, 0, 0, view.pixelRatio, 0, 0);
    drawBoardGrid(ctx, s);
    drawBoardLight(ctx);
    backdrop.key = key;
  }
  pen.drawImage(
    backdrop.canvas,
    0,
    0,
    backdrop.canvas.width / view.pixelRatio,
    backdrop.canvas.height / view.pixelRatio,
  );
}

function drawBoardGrid(ctx, s) {
  const cols = Math.ceil(view.width / s / 2) + 2;
  const rows = Math.ceil(view.height / s / 2) + 2;
  const cx = Math.floor(state.camera.x);
  const cy = Math.floor(state.camera.y);
  const from = cellToScreen(cx - cols, cy - rows);
  const to = cellToScreen(cx + cols, cy + rows);
  const left = from.x - s / 2;
  const top = from.y - s / 2;
  const right = to.x + s / 2;
  const bottom = to.y + s / 2;
  ctx.fillStyle = CELL_DARK;
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.fillStyle = CELL_LIGHT;
  ctx.beginPath();
  for (let y = cy - rows; y <= cy + rows; y++)
    for (let x = cx - cols; x <= cx + cols; x++)
      if ((x + y) & 1) ctx.rect(left + (x - cx + cols) * s, top + (y - cy + rows) * s, s, s);
  ctx.fill();
  ctx.strokeStyle = "#8f9bff1b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = left; x < right + 1; x += s) {
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
  }
  for (let y = top; y < bottom + 1; y += s) {
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
  }
  ctx.stroke();
}

// The board is lit from the piece in play and falls into the dark at the edges, like the key art.
function drawBoardLight(ctx) {
  const q = state.player ? cellToScreen(state.player.x, state.player.y) : { x: view.width / 2, y: view.height / 2 };
  const far = Math.hypot(view.width, view.height) * 0.62;
  let light = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, Math.min(420, far * 0.62));
  ctx.save();
  light.addColorStop(0, "rgba(104,142,255,.26)");
  light.addColorStop(0.45, "rgba(92,92,232,.11)");
  light.addColorStop(1, "rgba(92,92,232,0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, view.width, view.height);
  light = ctx.createRadialGradient(view.width / 2, view.height / 2, far * 0.45, view.width / 2, view.height / 2, far);
  light.addColorStop(0, "rgba(5,6,18,0)");
  light.addColorStop(1, "rgba(5,6,18,.72)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.restore();
}
