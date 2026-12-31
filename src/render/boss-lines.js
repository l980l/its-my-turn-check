import { cellSize, cellToScreen, view } from "../core/viewport.js";
import { bossDash } from "../rules/bosses.js";
import { pen } from "./canvas.js";
import { drawBossDash } from "./pieces.js";

function dashLine(boss, from) {
  const { cells, crash } = bossDash(boss);
  const end = crash || cells.at(-1);
  return [from, cellToScreen(end.x, end.y)];
}

// Both ends of an attack lane; long enough to leave the screen.
function laneEnds(axis, { x, y }) {
  const span = Math.max(view.width, view.height) * 1.5;
  if (axis === "row")
    return [
      { x: 0, y },
      { x: view.width, y },
    ];
  if (axis === "column")
    return [
      { x, y: 0 },
      { x, y: view.height },
    ];
  const slope = axis === "diagDown" ? 1 : -1;
  return [
    { x: x - span, y: y - span * slope },
    { x: x + span, y: y + span * slope },
  ];
}

// Boss telegraphs are solid red danger lanes, deliberately distinct
// from the red dashed lines that represent enemy movement history.
function strokeLane(pulse) {
  const s = cellSize();
  pen.globalAlpha = pulse * 0.18;
  pen.strokeStyle = "#ff5577";
  pen.shadowBlur = 0;
  pen.lineWidth = Math.max(16, s * 0.48);
  pen.stroke();
  pen.globalAlpha = pulse;
  pen.shadowColor = "#ff315d";
  pen.shadowBlur = 18;
  pen.lineWidth = Math.max(3, s * 0.09);
  pen.stroke();
}

export function drawBossLines(boss) {
  if (!boss?.bossAxis || !["telegraph", "sealed"].includes(boss.bossPhase)) return;
  const at = cellToScreen(boss.x, boss.y);
  pen.save();
  pen.strokeStyle = "#ff5577";
  pen.shadowColor = "#ff315d";
  pen.setLineDash([]);
  [boss.bossAxis, boss.rageAxis].filter(Boolean).forEach((axis, index) => {
    const pulse = (0.66 + Math.sin(performance.now() / 130) * 0.16) * (index ? 0.8 : 1);
    const [from, to] = !index && boss.gimmick === "charge" ? dashLine(boss, at) : laneEnds(axis, at);
    pen.beginPath();
    pen.moveTo(from.x, from.y);
    pen.lineTo(to.x, to.y);
    strokeLane(pulse);
  });
  if (boss.bossPhase === "telegraph") drawBossDash(boss);
  pen.restore();
}
