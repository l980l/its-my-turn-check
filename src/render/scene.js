import { PLAYER_COLOR } from "../core/palette.js";
import { party } from "../core/party.js";
import { PIECE_GLYPHS } from "../core/pieces.js";
import { state } from "../core/state.js";
import { cellSize, cellToScreen, view } from "../core/viewport.js";
import { currentBoss } from "../rules/board.js";
import * as EnemyTraits from "../rules/enemy-traits.js";
import { drawBackdrop } from "./backdrop.js";
import { drawBossLines } from "./boss-lines.js";
import { canvas, pen } from "./canvas.js";
import { drawCoopAlly, drawCoopHint, drawFallenPlayers } from "./coop-overlay.js";
import { drawEdgeEnemies } from "./edge-markers.js";
import { drawEffects, drawParticles } from "./effect-painters.js";
import { drawEdgeMoves, drawMoveMarkers } from "./move-markers.js";
import { drawBossPlate, drawEnemyBadges, drawPiece } from "./pieces.js";
import { drawRewind } from "./rewind-scene.js";
import { drawPieceSprite } from "./sprites.js";
import { drawEmbers, drawFieldItem, drawScars, drawTerrainTile } from "./tiles.js";
import { drawEnemyTrail, drawPlayerTrail } from "./trails.js";

const drawPlayer = () => drawPiece(state.player.x, state.player.y, state.player.piece);

function drawEnemies(boss) {
  for (const e of state.enemies) drawPiece(e.x, e.y, e.type, true, e.hp || 1, e.boss, e.bossPhase);
  const protectedLive = EnemyTraits.protectedEnemies(state.enemies);
  for (const enemy of state.enemies) drawEnemyBadges(enemy, protectedLive);
  if (boss) drawBossPlate(boss);
}

function drawCoop() {
  if (!party.session) return;
  drawCoopHint();
  drawCoopAlly();
  if (party.session.replaying) drawFallenPlayers();
}

// The captured piece fades while a ring spreads from it.
function drawDeath() {
  const at = cellToScreen(state.player.x, state.player.y);
  const s = cellSize();
  const time = 1 - state.death / 1.1;
  pen.save();
  pen.globalAlpha = 1 - time;
  pen.fillStyle = "#f5efff";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  if (state.pre) {
    pen.font = `700 ${s * 0.45}px 'Gowun Batang', serif`;
    pen.fillText(PIECE_GLYPHS[state.player.piece], at.x, at.y);
  } else drawPieceSprite(state.player.piece, at.x, at.y, s * 0.52, PLAYER_COLOR);
  pen.globalAlpha = 1;
  pen.strokeStyle = "#ff315d";
  pen.lineWidth = 5 * (1 - time) + 1;
  pen.shadowBlur = 28;
  pen.shadowColor = "#ff315d";
  pen.beginPath();
  pen.arc(at.x, at.y, s * (0.25 + time * 1.9), 0, Math.PI * 2);
  pen.stroke();
  pen.restore();
}

// The board from back to front.
export function drawScene() {
  // A hidden page or frame has no size. Copying an empty canvas throws, and that would end the frame loop.
  if (!canvas.width || !canvas.height) return;
  if (state.phase === "rewind") {
    drawRewind();
    return;
  }
  const boss = currentBoss();
  const captured = state.phase === "captured";
  const dead = state.phase === "dead";
  pen.clearRect(0, 0, view.width, view.height);
  drawBackdrop(cellSize());
  state.terrain.forEach((tile) => drawTerrainTile(tile));
  drawScars(state.enemies, state.wave);
  drawEmbers(state.emberHazards);
  drawBossLines(boss);
  drawEnemyTrail();
  drawPlayerTrail();
  drawEffects();
  drawMoveMarkers(boss);
  drawEdgeMoves();
  drawEdgeEnemies();
  if (captured) drawPlayer(); // under the enemy that took it
  state.items.forEach((item) => drawFieldItem(item));
  drawEnemies(boss);
  if (!dead && !captured && (!party.session || state.player.alive)) drawPlayer();
  drawCoop();
  if (dead) drawDeath();
  drawParticles();
  pen.globalAlpha = 1;
}
