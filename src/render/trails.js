import { COMBO_COLORS } from "../core/palette.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { cellToScreen } from "../core/viewport.js";
import { pen } from "./canvas.js";

// Every enemy's last move in one stroke, so the glow is blurred once and not once per enemy.
export function strokeEnemyTrail(trail) {
  pen.beginPath();
  trail.forEach((move) => {
    const from = cellToScreen(move.x1, move.y1);
    const to = cellToScreen(move.x2, move.y2);
    const via = move.via && cellToScreen(move.via.x, move.via.y);
    pen.moveTo(from.x, from.y);
    if (via) pen.lineTo(via.x, via.y);
    pen.lineTo(to.x, to.y);
  });
  pen.stroke();
}

export function drawEnemyTrail() {
  if (!state.showEnemyTrail || !state.enemyTrail.length) return;
  pen.save();
  pen.globalAlpha = 0.52;
  pen.strokeStyle = "#ff5577";
  pen.shadowColor = "#ff315d";
  pen.shadowBlur = 10;
  pen.lineWidth = 2;
  pen.lineCap = "round";
  pen.setLineDash([5, 6]);
  strokeEnemyTrail(state.enemyTrail);
  pen.restore();
}

export function drawPlayerTrail() {
  if (!state.trail.length) return;
  const color = state.chain ? COMBO_COLORS[(state.chain - 1) % COMBO_COLORS.length] : "#53f0e4";
  pen.save();
  pen.strokeStyle = color;
  pen.shadowColor = color;
  pen.shadowBlur = 18;
  pen.lineWidth = 5;
  pen.lineJoin = "round";
  pen.lineCap = "round";
  pen.beginPath();
  state.trail.forEach((move, i) => {
    const previous = state.trail[i - 1];
    // Two players share the trail, so a move may start somewhere else than the last one ended.
    const jumps = party.session && previous && (previous.x2 !== move.x1 || previous.y2 !== move.y1);
    if (!previous || jumps) {
      const from = cellToScreen(move.x1, move.y1);
      pen.moveTo(from.x, from.y);
    }
    const to = cellToScreen(move.x2, move.y2);
    if (move.via) {
      const via = cellToScreen(move.via.x, move.via.y);
      pen.lineTo(via.x, via.y);
    }
    pen.lineTo(to.x, to.y);
  });
  pen.stroke();
  pen.restore();
}
