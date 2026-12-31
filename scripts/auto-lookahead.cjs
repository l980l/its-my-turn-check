"use strict";

// Measurement-only AUTO that looks two moves ahead. The game's own AUTO is not
// changed: simulations pass patchSource to createGameHarness as `patch`.
//
// For every quiet move (no capture, not already judged lethal) it predicts the
// enemies' reply toward the landing cell, then counts what the piece could do
// from there next turn: safe cells to move to and enemies it could capture. A
// landing with neither is a trap. This is the policy behind the solo knight
// re-measurement (docs/balance/piece-choice-report.md, 2026-11-11).

// LOOKAHEAD_WEIGHTS="safe,capture,trap,safeCap" overrides these for tuning runs.
const [safe, capture, trap, safeCap] = (process.env.LOOKAHEAD_WEIGHTS || "25,120,3000,2").split(",").map(Number);
const WEIGHTS = { safe, capture, trap, safeCap };

const LOOKAHEAD = `
  function lookaheadScore(landing) {
    const p = state.player, saved = { x: p.x, y: p.y, enemies: state.enemies };
    // Enemies step toward the landing cell, nearest first, as wouldBeCaptured assumes.
    const board = state.enemies.map((enemy) => ({ ...enemy })), used = new Set();
    board.filter((enemy) => !enemy.boss)
      .sort((a, b) => distance(a, landing) - distance(b, landing))
      .forEach((enemy) => {
        const next = stepToward(enemy, landing, board);
        if (next.x === landing.x && next.y === landing.y) return;
        if (!used.has(cellKey(next.x, next.y))) { enemy.x = next.x; enemy.y = next.y; used.add(cellKey(next.x, next.y)); }
      });
    let safe = 0, captures = 0;
    try {
      p.x = landing.x; p.y = landing.y; state.enemies = board;
      for (const [dx, dy] of moveOffsets(p.piece)) {
        const cell = { x: landing.x + dx, y: landing.y + dy };
        if (isWall(cell.x, cell.y) || !pathClear(landing, cell, p.piece)) continue;
        const target = board.find((enemy) => enemy.x === cell.x && enemy.y === cell.y);
        if (target) { if (!target.boss || target.bossPhase === "vulnerable") captures++; continue; }
        if (!wouldBeCaptured(cell)) safe++;
      }
    } finally { p.x = saved.x; p.y = saved.y; state.enemies = saved.enemies; }
    return Math.min(safe, ${WEIGHTS.safeCap}) * ${WEIGHTS.safe} + captures * ${WEIGHTS.capture} - (safe + captures ? 0 : ${WEIGHTS.trap});
  }
`;
const AUTO = "function rateMove(m) {";
const HOOK = "  score += coopAutoScore(landing, targets, remaining);";

// The helpers the measurement needs beyond what auto-play.js imports itself.
const IMPORTS = `import { cellKey } from "../core/geometry.js";
import { stepToward } from "./enemies.js";
import { moveOffsets } from "./movement.js";
`;
const extendImport = (source) =>
  source.replace(
    /import \{[^}]*\} from "\.\/board\.js";/,
    'import { currentBoss, isWall, pathClear, wormholeExit } from "./board.js";',
  );

function patchSource(source, file = "rules/auto-play.js") {
  if (file !== "rules/auto-play.js") return source;
  if (source.split(AUTO).length !== 2 || source.split(HOOK).length !== 2)
    throw new Error("rateMove markers changed in src/rules/auto-play.js");
  return (
    IMPORTS +
    extendImport(source)
      // Tests read the score directly; the harness only exports its fixed list.
      .replace(AUTO, `${LOOKAHEAD}globalThis.__lookaheadScore = lookaheadScore;\n${AUTO}`)
      .replace(HOOK, `${HOOK}\n  if (!targets.length && !lethal) score += lookaheadScore(landing);`)
  );
}

module.exports = { WEIGHTS, patchSource };
