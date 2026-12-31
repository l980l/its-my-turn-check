import { party } from "../core/party.js";
import { T } from "../core/text.js";
import { cellSize, cellToScreen, view } from "../core/viewport.js";
import * as TraitSystem from "../rules/traits.js";
import { pen } from "./canvas.js";
import { PIECE_SCALE } from "./pieces.js";
import { drawPieceSprite } from "./sprites.js";

const COOP_ALLY_COLOR = "#5dff9a";

// The partner's moves while they plan, and the cell one player suggested to the other.
export function drawCoopHint() {
  const s = cellSize();
  const hint = party.session.hint;
  pen.save();
  party.session.hintMoves.forEach((m) => {
    const q = cellToScreen(m.x, m.y);
    pen.strokeStyle = COOP_ALLY_COLOR;
    pen.globalAlpha = 0.45;
    pen.lineWidth = 1.5;
    pen.setLineDash([5, 4]);
    pen.strokeRect(q.x - s * 0.4, q.y - s * 0.4, s * 0.8, s * 0.8);
  });
  pen.setLineDash([]);
  if (hint) {
    const q = cellToScreen(hint.x, hint.y);
    const mine = hint.slot === party.session.view;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 160);
    pen.globalAlpha = 1;
    pen.fillStyle = `rgba(255,209,102,${0.16 + 0.14 * pulse})`;
    pen.fillRect(q.x - s * 0.42, q.y - s * 0.42, s * 0.84, s * 0.84);
    pen.strokeStyle = "#ffd166";
    pen.shadowColor = "#ffd166";
    pen.shadowBlur = 10 + 8 * pulse;
    pen.lineWidth = 3;
    pen.strokeRect(q.x - s * 0.42, q.y - s * 0.42, s * 0.84, s * 0.84);
    pen.shadowBlur = 0;
    pen.fillStyle = "#ffd166";
    pen.font = `700 ${Math.max(11, s * 0.17)}px 'Gowun Batang', serif`;
    pen.textAlign = "center";
    pen.textBaseline = "bottom";
    pen.fillText(mine ? T("내 추천", "My pick") : `P${hint.slot + 1}${T(" 추천", "’s pick")}`, q.x, q.y - s * 0.44);
  }
  pen.restore();
}

// Pin: a dashed line marks the cells whose enemies cannot move this turn.
function drawPinLine(me, ally) {
  const pin = me?.alive && TraitSystem.coopRule(me.traits, me.traitLevels, "pin", me.mastered);
  if (!pin) return;
  const dx = Math.abs(ally.x - me.x);
  const dy = Math.abs(ally.y - me.y);
  const span = Math.max(dx, dy);
  if (span < 2 || span > pin.reach || (dx && dy && dx !== dy)) return;
  const from = cellToScreen(me.x, me.y);
  const to = cellToScreen(ally.x, ally.y);
  pen.save();
  pen.strokeStyle = "#ffd166";
  pen.globalAlpha = 0.75;
  pen.lineWidth = 3;
  pen.setLineDash([8, 6]);
  pen.beginPath();
  pen.moveTo(from.x, from.y);
  pen.lineTo(to.x, to.y);
  pen.stroke();
  pen.restore();
}

function setLabelStyle(baseline) {
  pen.font = "bold 11px 'Gowun Batang'";
  pen.textAlign = "center";
  pen.textBaseline = baseline;
  pen.fillStyle = COOP_ALLY_COLOR;
}

// A fallen ally leaves a marker that positional team traits still use.
function drawFallenAlly(at, label) {
  pen.strokeStyle = COOP_ALLY_COLOR;
  pen.globalAlpha = 0.55;
  pen.lineWidth = 2;
  pen.setLineDash([4, 4]);
  pen.beginPath();
  pen.arc(at.x, at.y, cellSize() * 0.32, 0, Math.PI * 2);
  pen.stroke();
  pen.setLineDash([]);
  setLabelStyle("middle");
  pen.fillText(label, at.x, at.y);
}

function drawAllyPiece(ally, at, label) {
  const s = cellSize();
  // A white piece over a slightly larger green one reads as a green rim.
  drawPieceSprite(ally.piece, at.x, at.y, s * (PIECE_SCALE + 0.08), COOP_ALLY_COLOR);
  pen.shadowBlur = 0;
  drawPieceSprite(ally.piece, at.x, at.y, s * PIECE_SCALE, "#f1ffff");
  pen.shadowBlur = 30;
  setLabelStyle("bottom");
  pen.fillText(label, at.x, at.y - s * 0.38);
}

// An ally outside the screen: a disc at the edge with an arrow towards them.
function drawAllyPointer(at, label) {
  const middle = { x: view.width / 2, y: view.height / 2 };
  const dx = at.x - middle.x;
  const dy = at.y - middle.y;
  const scale = Math.min(
    Math.max(16, middle.x - 32) / Math.max(1, Math.abs(dx)),
    Math.max(16, middle.y - 80) / Math.max(1, Math.abs(dy)),
  );
  const x = middle.x + dx * scale;
  const y = middle.y + dy * scale;
  pen.shadowBlur = 14;
  pen.fillStyle = "#0d1330";
  pen.strokeStyle = COOP_ALLY_COLOR;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.arc(x, y, 13, 0, Math.PI * 2);
  pen.fill();
  pen.stroke();
  setLabelStyle("middle");
  pen.fillText(label, x, y);
  pen.translate(x, y);
  pen.rotate(Math.atan2(dy, dx));
  pen.beginPath();
  pen.moveTo(25, 0);
  pen.lineTo(17, -5);
  pen.lineTo(17, 5);
  pen.closePath();
  pen.fill();
}

export function drawCoopAlly() {
  const { roster, view: mySlot } = party.session;
  const [me, ally] = [roster[mySlot], roster[1 - mySlot]];
  if (!ally) return;
  const at = cellToScreen(ally.x, ally.y);
  const onScreen = at.x > 30 && at.x < view.width - 30 && at.y > 75 && at.y < view.height - 30;
  const label = `P${2 - mySlot}`;
  pen.save();
  drawPinLine(me, ally);
  if (!ally.alive) {
    if (me?.alive && onScreen && me.traits.some((id) => TraitSystem.byId[id]?.base.coop)) drawFallenAlly(at, label);
  } else {
    pen.shadowColor = COOP_ALLY_COLOR;
    pen.shadowBlur = 30;
    if (onScreen) drawAllyPiece(ally, at, label);
    else drawAllyPointer(at, label);
  }
  pen.restore();
}

// A replay marks where each player fell.
export function drawFallenPlayers() {
  const r = cellSize() * 0.2;
  party.session.roster.forEach((player, slot) => {
    if (player.alive) return;
    const { x, y } = cellToScreen(player.x, player.y);
    pen.save();
    pen.strokeStyle = "#ff5577";
    pen.lineWidth = 3;
    pen.beginPath();
    pen.moveTo(x - r, y - r);
    pen.lineTo(x + r, y + r);
    pen.moveTo(x + r, y - r);
    pen.lineTo(x - r, y + r);
    pen.stroke();
    pen.fillStyle = "#ffb6c8";
    pen.font = "12px 'Gowun Batang'";
    pen.textAlign = "center";
    pen.fillText(`P${slot + 1}`, x, y - r - 6);
    pen.restore();
  });
}
