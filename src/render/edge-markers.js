import { distance } from "../core/geometry.js";
import { DISPLAY_FONT, durabilityColor } from "../core/palette.js";
import { PIECE_GLYPHS } from "../core/pieces.js";
import { state } from "../core/state.js";
import { cellSize, cellToScreen, uiScale, view } from "../core/viewport.js";
import { bossWouldHit } from "../rules/bosses.js";
import { stepToward } from "../rules/enemies.js";
import * as EnemyTraits from "../rules/enemy-traits.js";
import { pen } from "./canvas.js";
import * as EnemyTraitIcons from "./enemy-trait-icons.js";
import { drawPieceSprite } from "./sprites.js";

export function edgeEnemyTargets() {
  if (!state.showOffscreenIndicators) return [];
  const unit = uiScale();
  const margin = 42 * unit;
  const candidates = state.enemies
    .map((e) => {
      const q = cellToScreen(e.x, e.y);
      const offscreen = q.x < 0 || q.x > view.width || q.y < 0 || q.y > view.height;
      if (!offscreen) return null;
      const step = e.boss ? null : stepToward(e);
      const danger = e.boss
        ? e.bossPhase !== "sanctuary" && bossWouldHit(e)
        : step.x === state.player.x && step.y === state.player.y;
      return { e, q, danger, distance: distance(e, state.player) };
    })
    .filter(Boolean)
    .sort((a, b) => Number(b.e.boss) - Number(a.e.boss) || a.distance - b.distance)
    .slice(0, 3);
  return candidates.map((target, index) => {
    const dx = target.q.x - view.width / 2;
    const dy = target.q.y - view.height / 2;
    const scale = Math.min(
      (view.width / 2 - margin) / Math.max(1, Math.abs(dx)),
      (view.height / 2 - margin) / Math.max(1, Math.abs(dy)),
    );
    const angle = Math.atan2(dy, dx);
    const offset = (index - (candidates.length - 1) / 2) * 42 * unit;
    const x = view.width / 2 + dx * scale - Math.sin(angle) * offset;
    const y = view.height / 2 + dy * scale + Math.cos(angle) * offset;
    return {
      ...target,
      x: Math.max(margin, Math.min(view.width - margin, x)),
      y: Math.max(margin, Math.min(view.height - margin, y)),
      angle,
    };
  });
}

function markerColor({ e, danger }) {
  if (danger) return "#ff315d";
  return e.boss ? "#ffd166" : durabilityColor(e.hp || 1);
}

function drawArrow({ x, y, angle, danger }, color, pulse) {
  pen.save();
  pen.globalAlpha = pulse;
  pen.translate(x, y);
  pen.rotate(angle);
  pen.fillStyle = color;
  pen.shadowColor = color;
  pen.shadowBlur = danger ? 24 : 14;
  pen.beginPath();
  pen.moveTo(20, 0);
  pen.lineTo(10, -5);
  pen.lineTo(10, 5);
  pen.closePath();
  pen.fill();
  pen.restore();
}

function drawPortrait({ e, x, y, danger }, color, pulse) {
  pen.save();
  pen.globalAlpha = pulse;
  pen.fillStyle = "#0d1330";
  pen.strokeStyle = color;
  pen.shadowColor = color;
  pen.shadowBlur = danger ? 22 : 12;
  pen.lineWidth = e.boss ? 3 : 2;
  pen.beginPath();
  pen.arc(x, y, e.boss ? 12 : 9, 0, Math.PI * 2);
  pen.fill();
  pen.stroke();
  pen.fillStyle = color;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  if (state.pre) {
    pen.font = `700 ${e.boss ? 17 : 13}px Georgia, serif`;
    pen.fillText(PIECE_GLYPHS[e.type], x, y + 1);
  } else drawPieceSprite(e.type, x, y + 1, e.boss ? 21 : 15, color);
  if (e.boss || danger) {
    pen.font = `400 10px ${DISPLAY_FONT}`;
    pen.fillText(danger ? "CHECK!" : "BOSS", x, y - (e.boss ? 21 : 18));
  }
  pen.restore();
}

export function drawEdgeEnemies() {
  for (const target of edgeEnemyTargets()) {
    const { e, x, y, danger } = target;
    // Marker art is drawn at 1x around its point, then grown with the UI scale.
    const unit = uiScale();
    const pulse = danger ? 0.62 + Math.sin(performance.now() / 95) * 0.38 : 1;
    const color = markerColor(target);
    pen.save();
    pen.translate(x, y);
    pen.scale(unit, unit);
    pen.translate(-x, -y);
    drawArrow(target, color, pulse);
    drawPortrait(target, color, pulse);
    pen.restore();
    // Badges follow the board's cell size, so they stay outside the UI scale.
    for (const badge of EnemyTraitIcons.layout(x, y, cellSize(), EnemyTraits.traitsOf(e), { edge: true }))
      EnemyTraitIcons.draw(pen, badge.x, badge.y, badge.size, badge.id, e.splitsLeft);
  }
}
