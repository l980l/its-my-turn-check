import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { cellSize, cellToScreen, edgeMoveTargets } from "../core/viewport.js";
import { playerSlot } from "../rules/bosses.js";
import { pen } from "./canvas.js";

// `boost` and `limit` lift the pulsing opacity of the fill.
const LOOKS = {
  safe: { rgb: "83,240,228", boost: 0.24, limit: 0.76, stroke: "#7ff8ef" },
  unsafe: { rgb: "255,49,93", boost: 0.18, limit: 0.65, stroke: "#ff5577" },
  boss: { rgb: "255,209,102", boost: 0.25, limit: 0.9, stroke: "#ffd166" },
  plain: { rgb: "83,240,228", boost: 0, limit: 1, stroke: "#53f0e4" },
};

const isAt = (cell) => (other) => other.x === cell.x && other.y === cell.y;

function kindOf(cell, boss) {
  if (boss?.bossPhase === "sanctuary") return boss.safeCells?.some(isAt(cell)) ? "safe" : "unsafe";
  const onBoss = state.enemies.some((enemy) => enemy.boss && enemy.bossPhase === "vulnerable" && isAt(cell)(enemy));
  return onBoss ? "boss" : "plain";
}

function drawSafeMark(cell, at, boss) {
  const s = cellSize();
  const gold = boss.anchors?.some((anchor) => anchor.slot === playerSlot() && isAt(cell)(anchor));
  pen.save();
  pen.strokeStyle = "#efffff";
  pen.shadowColor = "#53f0e4";
  pen.shadowBlur = 12;
  pen.lineWidth = 1.5;
  if (gold) {
    pen.fillStyle = "#ffd166";
    pen.shadowColor = "#ffd166";
    pen.fillRect(at.x - s * 0.19, at.y - s * 0.19, s * 0.38, s * 0.38);
  }
  pen.strokeRect(at.x - s * 0.19, at.y - s * 0.19, s * 0.38, s * 0.38);
  pen.restore();
}

export function drawMoveMarkers(boss) {
  // While the partner plans, show their moves (to suggest) instead of this player's own.
  if (party.session?.hintMoves?.length) return;
  const s = cellSize();
  const active = party.session ? party.session.interactive : state.phase === "player";
  const activeWidth = active ? 2 : 1;
  for (const cell of state.moves) {
    const at = cellToScreen(cell.x, cell.y);
    const kind = kindOf(cell, boss);
    const { rgb, boost, limit, stroke } = LOOKS[kind];
    const opacity = active ? 0.2 + 0.19 * Math.sin(performance.now() / 100) + state.flash * 0.35 : 0.07;
    pen.fillStyle = `rgba(${rgb},${kind === "plain" ? opacity : Math.min(limit, opacity + boost)})`;
    pen.fillRect(at.x - s * 0.42, at.y - s * 0.42, s * 0.84, s * 0.84);
    pen.strokeStyle = kind === "plain" && !active ? "#53f0e466" : stroke;
    pen.lineWidth = kind === "safe" ? 3 : activeWidth;
    pen.strokeRect(at.x - s * 0.42, at.y - s * 0.42, s * 0.84, s * 0.84);
    if (kind === "safe") drawSafeMark(cell, at, boss);
  }
}

// Off-screen moves stay selectable through a directional edge control,
// keeping the board at a stable, readable scale.
export function drawEdgeMoves() {
  for (const target of edgeMoveTargets()) {
    pen.save();
    pen.translate(target.x, target.y);
    pen.rotate(target.angle);
    pen.fillStyle = "#53f0e4";
    pen.shadowColor = "#53f0e4";
    pen.shadowBlur = 14;
    pen.beginPath();
    pen.moveTo(10, 0);
    pen.lineTo(-6, -7);
    pen.lineTo(-6, 7);
    pen.closePath();
    pen.fill();
    pen.restore();
  }
}
