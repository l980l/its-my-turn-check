import { DISPLAY_FONT } from "../core/palette.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { cellSize, cellToScreen, uiScale, view } from "../core/viewport.js";
import * as EnemyTraits from "../rules/enemy-traits.js";
import { sceneLabel } from "../rules/rewind-log.js";
import { drawBackdrop } from "./backdrop.js";
import { boxPath, pen } from "./canvas.js";
import { drawBossPlate, drawEnemyBadges, drawPiece, drawToppled } from "./pieces.js";
import { drawEmbers, drawFieldItem, drawScars, drawTerrainTile } from "./tiles.js";
import { strokeEnemyTrail } from "./trails.js";

// Header for the replay: which beat, how the run ended, and a legend whose
// line samples match the trails drawn on the board.
function drawRewindHeader(replay, snapshot) {
  const unit = uiScale();
  pen.save();
  pen.scale(unit, unit);
  drawRewindHeaderAt(replay, snapshot, view.width / unit);
  pen.restore();
}

// W here is the header's own width, already divided by the UI scale.
function drawRewindHeaderAt(replay, snapshot, W) {
  const top = 14;
  const height = 92;
  const cardW = Math.min(W - 32, 460);
  const left = (W - cardW) / 2;
  const inner = Math.max(120, cardW - 40);
  const fit = (text, font, px) => {
    pen.font = font.replace("{px}", px);
    const width = pen.measureText(text).width;
    if (width > inner) pen.font = font.replace("{px}", Math.max(12, Math.floor((px * inner) / width)));
  };
  pen.save();
  boxPath(left, top, cardW, height, 10);
  pen.fillStyle = "#0d1026f2";
  pen.fill();
  pen.strokeStyle = "#ff8da566";
  pen.lineWidth = 1;
  pen.stroke();
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  // "◆ REWIND" tag, the diamond drawn so it matches the dock's beat markers.
  pen.font = `400 13px ${DISPLAY_FONT}`;
  const tag = "REWIND";
  const tagW = pen.measureText(tag).width;
  const tagX = W / 2 + 7;
  pen.fillStyle = "#ff8da5";
  pen.fillText(tag, tagX, top + 19);
  pen.save();
  pen.translate(tagX - tagW / 2 - 10, top + 19);
  pen.rotate(Math.PI / 4);
  pen.fillStyle = "#ff5577";
  pen.fillRect(-3.5, -3.5, 7, 7);
  pen.restore();
  fit(sceneLabel(snapshot), "700 {px}px 'Gowun Batang', serif", 18);
  pen.fillStyle = "#eff4ff";
  pen.fillText(sceneLabel(snapshot), W / 2, top + 45);
  // Legend: "━ 내 이동   ┄ 적 이동", each with its own line sample.
  pen.font = "700 12px 'Gowun Batang', serif";
  const sample = 22;
  const gapIn = 6;
  const gapOut = 22;
  const mine = T("내 이동", "My moves");
  const theirs = T("적 이동", "Enemy moves");
  const total = sample * 2 + gapIn * 2 + gapOut + pen.measureText(mine).width + pen.measureText(theirs).width;
  let x = W / 2 - total / 2;
  const y = top + 72;
  pen.textAlign = "left";
  pen.lineCap = "round";
  pen.strokeStyle = "#53f0e4";
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(x + sample, y);
  pen.stroke();
  x += sample + gapIn;
  pen.fillStyle = "#9beee9";
  pen.fillText(mine, x, y);
  x += pen.measureText(mine).width + gapOut;
  pen.strokeStyle = "#ff5577";
  pen.lineWidth = 2.5;
  pen.setLineDash([5, 4]);
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(x + sample, y);
  pen.stroke();
  pen.setLineDash([]);
  x += sample + gapIn;
  pen.fillStyle = "#ffb4c5";
  pen.fillText(theirs, x, y);
  pen.restore();
}

export function drawRewind() {
  const replay = state.rewind;
  const snapshot = replay && state.rewindHistory[replay.index];
  if (!snapshot) return;
  const savedCamera = state.camera;
  state.camera = { x: snapshot.player.x, y: snapshot.player.y };
  pen.clearRect(0, 0, view.width, view.height);
  const s = cellSize();
  drawBackdrop(s);
  snapshot.terrain.forEach((tile) => drawTerrainTile(tile));
  drawScars(snapshot.enemies, snapshot.wave);
  // Each snapshot preserves the movement that led into this board state.
  // Player paths stay solid cyan; every enemy move in the beat stays red and dashed.
  if (snapshot.trail?.length) {
    pen.save();
    pen.strokeStyle = "#53f0e4";
    pen.shadowColor = "#53f0e4";
    pen.shadowBlur = 18;
    pen.lineWidth = 5;
    pen.lineJoin = "round";
    pen.lineCap = "round";
    pen.beginPath();
    const first = cellToScreen(snapshot.trail[0].x1, snapshot.trail[0].y1);
    pen.moveTo(first.x, first.y);
    snapshot.trail.forEach((trail) => {
      if (trail.via) {
        const via = cellToScreen(trail.via.x, trail.via.y);
        pen.lineTo(via.x, via.y);
      }
      const end = cellToScreen(trail.x2, trail.y2);
      pen.lineTo(end.x, end.y);
    });
    pen.stroke();
    pen.restore();
  }
  if (snapshot.enemyTrail?.length) {
    pen.save();
    pen.strokeStyle = "#ff5577";
    pen.shadowColor = "#ff315d";
    pen.shadowBlur = 12;
    pen.globalAlpha = 0.82;
    pen.lineWidth = 2.5;
    pen.lineCap = "round";
    pen.setLineDash([7, 7]);
    strokeEnemyTrail(snapshot.enemyTrail);
    pen.restore();
  }
  snapshot.items.forEach((item) => drawFieldItem(item));
  drawEmbers(snapshot.emberHazards || []);
  const captured = snapshot.enemies.some((enemy) => enemy.x === snapshot.player.x && enemy.y === snapshot.player.y);
  snapshot.enemies.forEach((enemy) =>
    drawPiece(enemy.x, enemy.y, enemy.type, true, enemy.hp || 1, enemy.boss, enemy.bossPhase),
  );
  const protectedReplay = EnemyTraits.protectedEnemies(snapshot.enemies);
  snapshot.enemies.forEach((enemy) => drawEnemyBadges(enemy, protectedReplay));
  const bossThen = snapshot.enemies.find((enemy) => enemy.boss);
  if (bossThen) drawBossPlate(bossThen);
  if (captured) drawToppled(snapshot.player);
  else drawPiece(snapshot.player.x, snapshot.player.y, snapshot.player.piece);
  drawRewindHeader(replay, snapshot);
  state.camera = savedCamera;
}
