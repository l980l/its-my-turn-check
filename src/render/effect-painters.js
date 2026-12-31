import { state } from "../core/state.js";
import { cellSize, cellToScreen } from "../core/viewport.js";
import { pen } from "./canvas.js";
import * as EnemyTraitIcons from "./enemy-trait-icons.js";

function glow(color, blur, width, shadow = color) {
  pen.strokeStyle = color;
  pen.shadowColor = shadow;
  pen.shadowBlur = blur;
  pen.lineWidth = width;
}

function ring(x, y, radius, start = 0) {
  pen.beginPath();
  pen.arc(x, y, radius, start, Math.PI * 2 + start);
  pen.stroke();
}

// A line from the piece to the enemy its trait struck.
const strike =
  (color, shadow) =>
  ({ effect, at, time }) => {
    const end = cellToScreen(effect.x2, effect.y2);
    glow(color, 20, 5 * (1 - time) + 1, shadow);
    pen.beginPath();
    pen.moveTo(at.x, at.y);
    if (effect.via) {
      const via = cellToScreen(effect.via.x, effect.via.y);
      pen.lineTo(via.x, via.y);
    }
    pen.lineTo(end.x, end.y);
    pen.stroke();
  };

// How each effect type looks: `at` is its place on the canvas, `time` runs from 0 to 1, `size` is a cell.
// A new effect needs only one more entry here.
const PAINTERS = {
  enemyHeal({ effect, at, size }) {
    const target = cellToScreen(effect.x2, effect.y2);
    pen.strokeStyle = "#6ee7b7";
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(at.x, at.y);
    pen.lineTo(target.x, target.y);
    pen.stroke();
    EnemyTraitIcons.draw(pen, target.x, target.y - size * 0.25, Math.min(24, size * 0.34), "healer");
  },
  hiddenGrowth({ effect, at, time, size }) {
    const mastered = effect.kind === "mastery" || effect.kind === "masterStrike";
    const points = mastered ? 8 : 6;
    const radius = size * (0.3 + time * (mastered ? 1.8 : 1.2));
    pen.globalAlpha *= 0.65;
    pen.translate(at.x, at.y);
    glow(effect.color, 12, mastered ? 2.5 : 1.8);
    pen.setLineDash([]);
    pen.beginPath();
    for (let i = 0; i <= points; i++) {
      const angle = (i * Math.PI * 2) / points + time * (mastered ? 0.45 : -0.4);
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) pen.moveTo(x, y);
      else pen.lineTo(x, y);
    }
    pen.stroke();
    if (mastered) ring(0, 0, radius * 0.72);
  },
  shockwave({ at, time, size }) {
    glow("#c274ff", 18, 4 * (1 - time) + 1);
    ring(at.x, at.y, size * (0.18 + time * 1.35));
  },
  magnet({ at, time, size }) {
    glow("#62d8ff", 16, 2);
    pen.setLineDash([7, 5]);
    ring(at.x, at.y, size * (0.45 + time * 1.65), -time * 7);
  },
  royal({ at, time, size }) {
    const half = size * (0.22 + time * 0.34);
    glow("#ffd166", 14, 2.5);
    pen.translate(at.x, at.y);
    pen.rotate((time * Math.PI) / 2);
    pen.strokeRect(-half, -half, half * 2, half * 2);
  },
  stride({ effect, at, time, size }) {
    const { dx, dy } = effect;
    const back = size * (0.15 + time * 1.4);
    glow("#53f0e4", 14, 3);
    pen.beginPath();
    pen.moveTo(at.x - dx * back, at.y - dy * back);
    pen.lineTo(at.x + dx * size * 0.18, at.y + dy * size * 0.18);
    pen.stroke();
  },
  spark({ at, time, size }) {
    const reach = size * (0.25 + time * 0.7);
    glow("#fff3a3", 18, 2, "#ffd166");
    // One stroke for all eight rays: every stroke blurs its own glow, which is the slow part.
    pen.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 + time * 0.5;
      pen.moveTo(at.x, at.y);
      pen.lineTo(at.x + Math.cos(angle) * reach, at.y + Math.sin(angle) * reach);
    }
    pen.stroke();
  },
  echo: strike("#ff8df5", "#ff4dff"),
  fork: strike("#6ee7ff", "#4b8dff"),
  cross: strike("#ffd166", "#ff9f43"),
  slip({ at, time, size }) {
    glow("#53f0e4", 16, 2.5);
    pen.setLineDash([4, 5]);
    ring(at.x, at.y, size * (0.34 + time * 1.2));
  },
};

export function drawEffects() {
  const size = cellSize();
  for (const effect of state.effects) {
    const left = effect.life / effect.max;
    pen.save();
    pen.globalAlpha = Math.max(0, left);
    pen.lineCap = "round";
    PAINTERS[effect.type]?.({ effect, at: cellToScreen(effect.x, effect.y), time: 1 - left, size });
    pen.restore();
  }
}

export function drawParticles() {
  for (const particle of state.particles) {
    const at = cellToScreen(particle.x, particle.y);
    const size = particle.size || 4;
    pen.save();
    pen.globalAlpha = Math.max(0, particle.life * 2);
    pen.fillStyle = particle.color;
    if (particle.shard || particle.metal) {
      pen.translate(at.x, at.y);
      pen.rotate(particle.angle || 0);
      if (particle.shard) pen.fillRect(-size / 2, -size / 4, size, size / 2);
      else pen.fillRect(-size / 2, -Math.max(1, size * 0.11), size, Math.max(2, size * 0.22));
    } else pen.fillRect(at.x - size / 2, at.y - size / 2, size, size);
    pen.restore();
  }
}
