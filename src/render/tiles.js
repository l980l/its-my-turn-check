import { cellSize, cellToScreen, view } from "../core/viewport.js";
import { FIELD_ITEMS } from "../rules/field-items.js";
import { pen } from "./canvas.js";
import * as EnemyTraitIcons from "./enemy-trait-icons.js";

// The tutorial reuses this drawer on its own canvas, so the context, centre
// and cell size can be passed in instead of coming from the live board.
export function drawTerrainTile(
  tile,
  ctx = pen,
  q = cellToScreen(tile.x, tile.y),
  s = cellSize(),
  pulse = 0.75 + Math.sin(performance.now() / 260 + tile.x) * 0.16,
) {
  ctx.save();
  ctx.translate(q.x, q.y);
  if (tile.type === "wall") {
    ctx.fillStyle = "#272b40";
    ctx.strokeStyle = "#78809b";
    ctx.lineWidth = 2;
    ctx.fillRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8);
    ctx.strokeRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8);
    ctx.strokeStyle = "#a5acc4";
    ctx.globalAlpha = 0.48;
    for (let y = -0.22; y <= 0.22; y += 0.22) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.34, y * s);
      ctx.lineTo(s * 0.34, y * s);
      ctx.stroke();
    }
  } else if (tile.type === "amplifier") {
    ctx.strokeStyle = "#5a8dff";
    ctx.shadowColor = "#5a8dff";
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#111a38";
    ctx.fillRect(-s * 0.29, -s * 0.29, s * 0.58, s * 0.58);
    ctx.strokeRect(-s * 0.29, -s * 0.29, s * 0.58, s * 0.58);
    ctx.fillStyle = "#dce7ff";
    ctx.font = `700 ${s * 0.31}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("^", 0, 1);
  } else if (tile.type === "inhibitor") {
    ctx.strokeStyle = "#ff5577";
    ctx.shadowColor = "#ff5577";
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#2a101d";
    ctx.fillRect(-s * 0.29, -s * 0.29, s * 0.58, s * 0.58);
    ctx.strokeRect(-s * 0.29, -s * 0.29, s * 0.58, s * 0.58);
    ctx.fillStyle = "#ffdce5";
    ctx.font = `700 ${s * 0.31}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("v", 0, -s * 0.04);
  } else if (tile.type === "wormhole") {
    const colors = ["#b971ff", "#53f0e4", "#ff72c9"];
    const col = colors[(tile.pair - 1) % colors.length];
    ctx.strokeStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#11172c";
    ctx.fillRect(-s * 0.31, -s * 0.31, s * 0.62, s * 0.62);
    ctx.strokeRect(-s * 0.31, -s * 0.31, s * 0.62, s * 0.62);
    ctx.globalAlpha = 0.45;
    ctx.strokeRect(-s * 0.15, -s * 0.15, s * 0.3, s * 0.3);
  }
  ctx.restore();
}

export function drawFieldItem(
  item,
  ctx = pen,
  q = cellToScreen(item.x, item.y),
  s = cellSize(),
  pulse = 0.78 + Math.sin(performance.now() / 180) * 0.18,
) {
  const data = FIELD_ITEMS[item.type];
  ctx.save();
  ctx.globalAlpha = Math.min(1, item.life / 1.3) * pulse;
  ctx.fillStyle = "#11172c";
  ctx.strokeStyle = data.color;
  ctx.shadowColor = data.color;
  ctx.shadowBlur = 18;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(q.x, q.y, s * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = data.color;
  ctx.font = `700 ${s * 0.31}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(data.icon, q.x, q.y + s * 0.01);
  ctx.restore();
}

// Cells a void dash has closed. They look like holes and fade on their last turn.
export function drawScars(enemies, wave) {
  const s = cellSize();
  enemies
    .find((e) => e.boss)
    ?.scars?.forEach((cell) => {
      const q = cellToScreen(cell.x, cell.y);
      const left = cell.until - wave;
      pen.save();
      pen.globalAlpha = left <= 1 ? 0.5 : 1;
      pen.fillStyle = "#05030d";
      pen.fillRect(q.x - s * 0.46, q.y - s * 0.46, s * 0.92, s * 0.92);
      pen.strokeStyle = "#c084fc";
      pen.lineWidth = 2;
      pen.strokeRect(q.x - s * 0.4, q.y - s * 0.4, s * 0.8, s * 0.8);
      pen.beginPath();
      pen.moveTo(q.x - s * 0.22, q.y - s * 0.22);
      pen.lineTo(q.x + s * 0.22, q.y + s * 0.22);
      pen.moveTo(q.x + s * 0.22, q.y - s * 0.22);
      pen.lineTo(q.x - s * 0.22, q.y + s * 0.22);
      pen.stroke();
      pen.restore();
    });
}

export function drawEmbers(hazards) {
  const s = cellSize();
  hazards.forEach((hazard) => {
    const q = cellToScreen(hazard.x, hazard.y);
    if (q.x < -s || q.x > view.width + s || q.y < -s || q.y > view.height + s) return;
    pen.save();
    pen.fillStyle = "#ff732c35";
    pen.strokeStyle = "#ff9f43";
    pen.lineWidth = 2;
    pen.fillRect(q.x - s * 0.44, q.y - s * 0.44, s * 0.88, s * 0.88);
    pen.strokeRect(q.x - s * 0.44, q.y - s * 0.44, s * 0.88, s * 0.88);
    pen.beginPath();
    pen.moveTo(q.x - s * 0.28, q.y - s * 0.28);
    pen.lineTo(q.x + s * 0.28, q.y + s * 0.28);
    pen.moveTo(q.x + s * 0.28, q.y - s * 0.28);
    pen.lineTo(q.x - s * 0.28, q.y + s * 0.28);
    pen.stroke();
    pen.restore();
    EnemyTraitIcons.draw(pen, q.x, q.y, Math.max(16, Math.min(24, s * 0.3)), "ember");
  });
}
