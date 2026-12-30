import { DIAGONAL, KNIGHT_JUMPS, ORTHOGONAL } from "../core/geometry.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { isWall, pathClear, terrainAt, wormholeExit } from "./board.js";
import * as TraitSystem from "./traits.js";

const KING_STEPS = [[0, 1], [0, -1], [1, 0], [-1, 0], ...DIAGONAL];
const SLIDES = { bishop: DIAGONAL, rook: ORTHOGONAL, queen: KING_STEPS };
const line = ([x, y], length) => Array.from({ length }, (_, i) => [x * (i + 1), y * (i + 1)]);

// Range from the board and the team, on top of the traits.
function extraRange(p) {
  const terrain = terrainAt(p.x, p.y)?.type;
  const field = state.rangeBoostMoves > 0 ? 2 : 0;
  const relay = state.relayMoves > 0 ? state.relayBoost || 1 : 0;
  const rally = party.session?.rallyStride() || 0;
  return field + relay + rally + Number(terrain === "amplifier") - Number(terrain === "inhibitor");
}

function knightOffsets(bonus) {
  const jumps = [...KNIGHT_JUMPS];
  for (let n = 3; n <= 2 + bonus; n++)
    jumps.push([1, n], [n, 1], [n, -1], [1, -n], [-1, -n], [-n, -1], [-n, 1], [-1, n]);
  return jumps;
}

function baseOffsets(piece, bonus) {
  if (piece === "knight") return knightOffsets(bonus);
  if (piece === "pawn" || piece === "king") return KING_STEPS.flatMap((step) => line(step, Math.max(1, 1 + bonus)));
  const offsets = (SLIDES[piece] || ORTHOGONAL).flatMap((step) => line(step, Math.max(1, 3 + bonus)));
  return piece === "bishop" ? [...offsets, [0, -1]] : offsets;
}

export function moveOffsets(piece, traits = state.player.traits) {
  const p = state.player;
  const augmentation = TraitSystem.movement(traits, p.traitLevels, p.mastered);
  const base = baseOffsets(piece, augmentation.stride + extraRange(p));
  if (!augmentation.royal) return base;
  // Royal Step extends each straight line past the piece's own reach, so a
  // king, rook or queen gains range from level 1 just like a knight does.
  const royal = ORTHOGONAL.flatMap(([x, y]) => {
    let reach = 0;
    while (base.some(([a, b]) => a === x * (reach + 1) && b === y * (reach + 1))) reach++;
    return Array.from({ length: augmentation.royal }, (_, i) => [x * (reach + i + 1), y * (reach + i + 1)]);
  });
  return [...base, ...royal].filter(([x, y], i, all) => all.findIndex(([a, b]) => a === x && b === y) === i);
}

export function refreshMoves() {
  const p = state.player;
  state.moves = moveOffsets(p.piece)
    .map(([x, y]) => ({ x: p.x + x, y: p.y + y }))
    .filter((m) => !isWall(m.x, m.y) && pathClear(p, m, p.piece))
    .filter((m) => {
      const exit = wormholeExit(m.x, m.y);
      return !state.enemies.some(
        (e) =>
          e.boss &&
          e.bossPhase !== "vulnerable" &&
          ((e.x === m.x && e.y === m.y) || (exit && e.x === exit.x && e.y === exit.y)),
      );
    });
  state.moveReach = {
    x: Math.max(1, ...state.moves.map((m) => Math.abs(m.x - p.x))),
    y: Math.max(1, ...state.moves.map((m) => Math.abs(m.y - p.y))),
  };
  if (party.session)
    state.moves = state.moves.filter((m) => {
      const exit = wormholeExit(m.x, m.y) || m;
      return !party.session.roster.some(
        (p) => p !== state.player && p.alive && ((p.x === m.x && p.y === m.y) || (p.x === exit.x && p.y === exit.y)),
      );
    });
  const castle = party.session?.castleTarget();
  if (castle) state.moves.push({ x: castle.x, y: castle.y, castle: true });
  for (const cell of party.session?.joinTargets() || [])
    if (!state.moves.some((m) => m.x === cell.x && m.y === cell.y)) state.moves.push({ ...cell, join: true });
}
