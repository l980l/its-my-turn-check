import { DISPLAY_FONT, PLAYER_COLOR, TEXT_FONT, durabilityColor } from "../core/palette.js";
import { party } from "../core/party.js";
import { PIECE_GLYPHS } from "../core/pieces.js";
import { state } from "../core/state.js";
import { T, units } from "../core/text.js";
import { cellSize, cellToScreen, openArea, uiScale, view } from "../core/viewport.js";
import { bossDash, bossDashStep } from "../rules/bosses.js";
import * as EnemyTraits from "../rules/enemy-traits.js";
import { boxPath, pen } from "./canvas.js";
import * as EnemyTraitIcons from "./enemy-trait-icons.js";
import { drawPieceSprite } from "./sprites.js";

// Piece art as a share of its cell.
export const PIECE_SCALE = 0.72;
const bossColor = (phase) => (phase === "vulnerable" ? "#53f0e4" : "#ff5577");

function pieceColor(enemy, hp, bossPiece, bossPhase) {
  if (bossPiece) return bossColor(bossPhase);
  if (enemy) return durabilityColor(hp);
  // In co-op your own piece glows white; the ally is drawn by drawCoopAlly with a green rim.
  return party.session ? "#f1ffff" : "#53f0e4";
}

export function drawPiece(x, y, t, enemy = false, hp = 1, bossPiece = false, bossPhase = "") {
  const q = cellToScreen(x, y);
  const s = cellSize();
  const col = pieceColor(enemy, hp, bossPiece, bossPhase);
  pen.save();
  // The glow scales with the cell; a wide one blurs a small piece's outline.
  pen.shadowBlur = s * (enemy && !bossPiece ? 0.16 : 0.4);
  pen.shadowColor = col;
  pen.fillStyle = enemy ? col : "#f1ffff";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  // Apple Symbols uses a 2048-unit em while the fixed SVG viewport is
  // 1760 units wide. These multipliers preserve the old canvas font sizes.
  if (!state.pre) drawPieceSprite(t, q.x, q.y, s * (bossPiece ? 0.96 : PIECE_SCALE), enemy ? col : PLAYER_COLOR);
  else {
    pen.font = `700 ${s * (bossPiece ? 0.94 : 0.62)}px Georgia, 'Times New Roman', serif`;
    pen.fillText(PIECE_GLYPHS[t], q.x, q.y);
  }
  if (bossPiece) {
    pen.strokeStyle = col;
    pen.lineWidth = 2;
    pen.strokeRect(q.x - s * 0.46, q.y - s * 0.46, s * 0.92, s * 0.92);
  }
  pen.restore();
}

const BOSS_STATUS = {
  vulnerable: () => T("공격 가능", "Attack now"),
  sealed: (e) => T(`봉인 ${e.seals} · 적을 처치하세요`, `${units(e.seals, "seal")} · Kill enemies`),
  sanctuary: () => T("SAFE 칸으로 이동하세요", "Move to a SAFE tile"),
  recover: () => T("회복 중", "Recovering"),
  telegraph: () => T("붉은 줄을 피하세요", "Avoid the red lines"),
};

// A boss's state, health and name. Drawn after every piece, at a size that stays readable when
// the board shrinks, and kept inside the screen.
export function drawBossPlate(e) {
  const q = cellToScreen(e.x, e.y);
  const s = cellSize();
  if (q.x < -s || q.x > view.width + s || q.y < -s || q.y > view.height + s) return;
  const open = e.bossPhase === "vulnerable";
  const col = bossColor(e.bossPhase);
  const unit = uiScale();
  const px = Math.max(13 * unit, s * 0.2);
  const status = (BOSS_STATUS[e.bossPhase] || BOSS_STATUS.telegraph)(e);
  const area = openArea();
  pen.save();
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = `700 ${px}px ${TEXT_FONT}`;
  const w = pen.measureText(status).width + px * 1.4;
  const h = px * 1.7;
  const x = Math.max(area.left + w / 2 + 6, Math.min(area.right - w / 2 - 6, q.x));
  const above = q.y - s * 0.56 - h / 2;
  const y = Math.min(area.bottom - h / 2 - 4, above - h / 2 > area.top + 4 ? above : q.y + s * 0.98 + h / 2 + px);
  pen.fillStyle = open ? "#53f0e4" : "#22091a";
  pen.strokeStyle = col;
  pen.lineWidth = 1.5;
  boxPath(x - w / 2, y - h / 2, w, h, 6);
  pen.fill();
  pen.stroke();
  pen.fillStyle = open ? "#04201f" : "#ffe3e9";
  pen.fillText(status, x, y);
  // One bar per point of health, then the name.
  const total = Math.max(1, e.maxHp || 1);
  const gap = 3;
  const full = Math.max(s * 0.94, 58 * unit);
  const bar = (full - gap * (total - 1)) / total;
  const top = q.y + s * 0.56;
  for (let i = 0; i < total; i++) {
    pen.fillStyle = i < e.hp ? col : "#3a2338";
    pen.fillRect(q.x - full / 2 + i * (bar + gap), top, bar, Math.max(4, s * 0.08));
  }
  pen.font = `400 ${Math.max(13 * unit, s * 0.17)}px ${DISPLAY_FONT}`;
  pen.lineJoin = "round";
  pen.lineWidth = 4;
  pen.strokeStyle = "#08091a";
  const name = (e.bossName || "BOSS") + (e.enraged ? " · RAGE" : "");
  const nameY = top + Math.max(4, s * 0.08) + Math.max(13 * unit, s * 0.17) * 0.85;
  const nameX = Math.max(
    area.left + pen.measureText(name).width / 2 + 6,
    Math.min(area.right - pen.measureText(name).width / 2 - 6, q.x),
  );
  pen.strokeText(name, nameX, nameY);
  pen.fillStyle = e.enraged ? "#ffb35c" : "#fff0f4";
  pen.fillText(name, nameX, nameY);
  pen.restore();
}

export function drawEnemyBadges(enemy, protectedSet) {
  const q = cellToScreen(enemy.x, enemy.y);
  const s = cellSize();
  if (q.x < -s || q.x > view.width + s || q.y < -s || q.y > view.height + s) return;
  if (protectedSet.has(enemy)) EnemyTraitIcons.drawProtection(pen, q.x, q.y, s * 0.7);
  EnemyTraitIcons.layout(q.x, q.y, s, EnemyTraits.traitsOf(enemy)).forEach((badge) =>
    EnemyTraitIcons.draw(pen, badge.x, badge.y, badge.size, badge.id, enemy.splitsLeft),
  );
}

// Where a dash ends: an arrowhead, or a gold cross where a charge will crash.
export function drawBossDash(e) {
  const { cells, crash } = bossDash(e);
  const [dx, dy] = bossDashStep(e);
  const end = crash || cells.at(-1);
  const s = cellSize();
  const q = cellToScreen(end.x, end.y);
  const r = s * 0.3;
  pen.globalAlpha = 0.95;
  pen.lineWidth = Math.max(3, s * 0.09);
  pen.strokeStyle = crash ? "#ffd166" : "#ff5577";
  pen.shadowColor = pen.strokeStyle;
  pen.shadowBlur = 14;
  pen.translate(q.x, q.y);
  pen.beginPath();
  if (crash) {
    pen.moveTo(-r, -r);
    pen.lineTo(r, r);
    pen.moveTo(r, -r);
    pen.lineTo(-r, r);
  } else {
    pen.rotate(Math.atan2(dy, dx));
    pen.moveTo(-r, -r);
    pen.lineTo(r * 0.6, 0);
    pen.lineTo(-r, r);
  }
  pen.stroke();
}

// On the checkmate beat the killer stands on the player's square, so the player's piece lies
// tipped over beside it, as a beaten king does.
export function drawToppled(player) {
  const q = cellToScreen(player.x, player.y);
  const s = cellSize();
  pen.save();
  pen.translate(q.x + s * 0.72, q.y + s * 0.26);
  pen.rotate(Math.PI * 0.44);
  pen.shadowColor = "#08091a";
  pen.shadowBlur = 10;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  drawPieceSprite(player.piece, 0, 0, s * PIECE_SCALE, PLAYER_COLOR);
  pen.restore();
}
