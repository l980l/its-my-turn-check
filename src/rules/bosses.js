import { DIAGONAL, ORTHOGONAL, cellKey, distance } from "../core/geometry.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { cellToScreen, view } from "../core/viewport.js";
import { currentBoss, isWall, pathClear, terrainAt, wormholeExit } from "./board.js";
import { addBurst } from "./effects.js";
import { wouldBeCaptured } from "./enemies.js";
import { moveOffsets } from "./movement.js";

// Two turns open: one is not enough for a rook that had to leave both lines, or for a king or knight.
export const BOSS_OPEN_TURNS = 2;
// Left alone, a boss rages after this many turns and gives way to the next one when that is due.
export const BOSS_RAGE_TURNS = 15;
export const BOSS_EVERY = 30;
// A hit after this many kills in a row takes two health instead of one.
export const BOSS_CHAIN = 5;
const BOSS_DASH = 5;
const BOSS_SCAR_TURNS = 6;
export const BLOOD_OPEN_TURNS = 3;
// One fight each; CROWN QUEEN goes through all four.
const BOSS_PATTERNS = ["charge", "blood", "void", "sanctuary"];
const ALL_AXES = ["row", "column", "diagDown", "diagUp"];
const PATTERN_AXES = { charge: ["row", "column"], void: ["diagDown", "diagUp"] };
const AXIS_STEP = { row: [1, 0], column: [0, 1], diagDown: [1, 1], diagUp: [1, -1] };
export const BOSS_TYPES = {
  rook: { name: "IRON ROOK", hp: 3, xp: 5, score: 5000, gimmick: "charge" },
  bishop: { name: "VOID BISHOP", hp: 4, xp: 6, score: 6500, gimmick: "void" },
  queen: { name: "CROWN QUEEN", hp: 4, xp: 8, score: 8000, gimmick: "crown" },
  bloodQueen: { name: "BLOOD QUEEN", piece: "queen", hp: 4, xp: 10, score: 10000, gimmick: "blood" },
  checkmateBishop: { name: "CHECKMATE BISHOP", piece: "bishop", hp: 4, xp: 9, score: 9000, gimmick: "sanctuary" },
};

function isOnAxis(e, axis, target = state.player) {
  if (axis === "row") return target.y === e.y;
  if (axis === "column") return target.x === e.x;
  if (axis === "diagDown") return target.x - e.x === target.y - e.y;
  return target.x - e.x === -(target.y - e.y);
}

// Which way a dash goes is fixed when it is announced, so it does not swing round while the player moves.
export function bossDashStep(e) {
  const [x, y] = AXIS_STEP[e.bossAxis];
  if (e.dash?.axis !== e.bossAxis) {
    const along = ((state.player.x - e.x) * x + (state.player.y - e.y) * y) / (Math.abs(x) + Math.abs(y));
    // Just past the player: any further and a king could not catch up while the boss is open.
    e.dash = {
      axis: e.bossAxis,
      sign: Math.sign(along) || 1,
      length: Math.max(2, Math.min(BOSS_DASH, Math.ceil(Math.abs(along)) + 1)),
    };
  }
  return [x * e.dash.sign, y * e.dash.sign];
}

export function playerSlot() {
  return party.session ? party.session.roster.indexOf(state.player) : 0;
}

function playerOn(x, y) {
  return party.session
    ? party.session.roster.some((p) => p.alive && p.x === x && p.y === y)
    : state.player.x === x && state.player.y === y;
}

// The cells a dash covers. A charge stops at the first wall or enemy; a void dash goes through both.
export function bossDash(e) {
  const [dx, dy] = bossDashStep(e);
  const cells = [];
  let crash = null;
  for (let i = 1; i <= e.dash.length && !crash; i++) {
    const x = e.x + dx * i;
    const y = e.y + dy * i;
    if (e.gimmick === "charge") {
      const victim = state.enemies.find((other) => other !== e && other.x === x && other.y === y);
      if (isWall(x, y)) {
        crash = { x, y };
        break;
      }
      if (victim) crash = { x, y, victim };
    }
    cells.push({ x, y });
  }
  return { cells, crash };
}

function isOnBossLine(e, target = state.player) {
  const main =
    e.gimmick === "charge"
      ? e.bossAxis && bossDash(e).cells.some((cell) => cell.x === target.x && cell.y === target.y)
      : e.bossAxis && isOnAxis(e, e.bossAxis, target);
  return Boolean(main || (e.rageAxis && isOnAxis(e, e.rageAxis, target)));
}

// Would the boss catch someone standing there on its next turn?
export function bossWouldHit(e, target = state.player) {
  if (e.bossPhase === "sanctuary")
    return Boolean(e.safeCells?.length) && !e.safeCells.some((cell) => cell.x === target.x && cell.y === target.y);
  return ["telegraph", "sealed"].includes(e.bossPhase) && isOnBossLine(e, target);
}

export function chooseSafeCells(e) {
  // A wormhole takes the player elsewhere, so it can never be a SAFE cell.
  const open = state.moves.filter((m) => !wormholeExit(m.x, m.y));
  const visible = open.filter((m) => {
    const q = cellToScreen(m.x, m.y);
    return q.x > 40 && q.x < view.width - 40 && q.y > 40 && q.y < view.height - 40;
  });
  const emptyVisible = visible.filter((m) => !state.enemies.some((enemy) => enemy.x === m.x && enemy.y === m.y));
  const candidates = [emptyVisible, visible, open].find((cells) => cells.length) || state.moves;
  // Half of the cells at first, fewer with every judgement.
  const share = 1 + Math.min(4, e.trials || 1) + (e.enraged ? 1 : 0);
  const cells = [...candidates].sort(() => Math.random() - 0.5);
  const calm = cells.findIndex((cell) => !wouldBeCaptured(cell));
  // At least one SAFE cell is out of the other enemies' reach, if there is such a cell at all.
  if (calm > 0) cells.unshift(...cells.splice(calm, 1));
  e.safeCells = cells.slice(0, Math.max(2, Math.ceil(candidates.length / share)));
  // The boss appears where it can be struck from the gold SAFE cell.
  const anchor = e.safeCells[0];
  if (!anchor) return;
  const spots = moveOffsets(state.player.piece)
    .map(([x, y]) => ({ x: anchor.x + x, y: anchor.y + y }))
    .filter(
      (cell) =>
        !terrainAt(cell.x, cell.y) &&
        !isWall(cell.x, cell.y) &&
        pathClear(anchor, cell, state.player.piece) &&
        !playerOn(cell.x, cell.y) &&
        !state.enemies.some((enemy) => enemy !== e && enemy.x === cell.x && enemy.y === cell.y),
    )
    .sort((a, b) => distance(a, anchor) - distance(b, anchor));
  // No gold cell when there is nowhere to land. In co-op each player gets their own.
  const slot = playerSlot();
  e.anchors = [
    ...(e.anchors || []).filter((gold) => gold.slot !== slot),
    ...(spots[0] ? [{ slot, x: anchor.x, y: anchor.y, land: spots[0] }] : []),
  ];
}

// The first four come in a new order every run, so the first boss is not always the same. CROWN QUEEN is always last.
export function rollBossOrder() {
  const order = ["rook", "bloodQueen", "bishop", "checkmateBishop"];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return [...order, "queen"];
}

function nextBossKind() {
  return state.bossOrder[Math.max(0, Math.floor(state.wave / BOSS_EVERY) - 1) % state.bossOrder.length];
}

const EIGHT_WAYS = [...ORTHOGONAL, ...DIAGONAL];
const BOSS_STEPS = { rook: ORTHOGONAL, bishop: DIAGONAL };

// Prefers a cell from which its next line runs through the player.
function bossRelocate(e, axis) {
  const occupied = new Set(state.enemies.filter((other) => other !== e).map((other) => cellKey(other.x, other.y)));
  const choices = [];
  (BOSS_STEPS[e.type] || EIGHT_WAYS).forEach(([dx, dy]) => {
    for (let step = 1; step <= 2; step++) {
      const q = { x: e.x + dx * step, y: e.y + dy * step };
      if (isWall(q.x, q.y) || occupied.has(cellKey(q.x, q.y))) break;
      if (distance(q, state.player) >= 3 && !party.session?.roster.some((p) => p.alive && p.x === q.x && p.y === q.y))
        choices.push(q);
    }
  });
  if (!choices.length) return false;
  const aimed = (cell) => Number(Boolean(axis) && isOnAxis(cell, axis));
  choices.sort(
    (a, b) => aimed(b) - aimed(a) || distance(a, state.player) - distance(b, state.player) || Math.random() - 0.5,
  );
  const from = { x: e.x, y: e.y };
  const to = choices[0];
  e.x = to.x;
  e.y = to.y;
  state.enemyTrail.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, boss: true });
  addBurst(to.x, to.y, e.enraged ? "#ff9f43" : "#ff5577", 18);
  return true;
}

export function spawnBoss(kind = nextBossKind()) {
  const old = currentBoss();
  if (old && !(state.wave - old.bornWave >= BOSS_EVERY)) return;
  const data = BOSS_TYPES[kind];
  if (!data) return;
  const p = state.player;
  const spots = [
    [0, -4],
    [4, 0],
    [0, 4],
    [-4, 0],
  ]
    .sort(() => Math.random() - 0.5)
    .map(([x, y]) => ({ x: p.x + x, y: p.y + y }));
  const q = spots.find(
    (spot) =>
      !terrainAt(spot.x, spot.y) &&
      !state.enemies.some((e) => e.x === spot.x && e.y === spot.y) &&
      (!party.session || !party.session.players().some((ally) => ally.alive && ally.x === spot.x && ally.y === spot.y)),
  );
  if (!q) return;
  if (old) {
    state.enemies = state.enemies.filter((e) => e !== old);
    addBurst(old.x, old.y, "#ff5577", 24);
  }
  // Every round of five makes them tougher.
  const hp = data.hp + Math.min(3, Math.max(0, Math.floor((state.wave / BOSS_EVERY - 1) / state.bossOrder.length)));
  const fresh = {
    x: q.x,
    y: q.y,
    bornWave: state.wave,
    replaced: old?.bossName || "",
    type: data.piece || kind,
    bossType: kind,
    hp,
    maxHp: hp,
    boss: true,
    bossName: data.name,
    bossXp: data.xp,
    bossScore: data.score,
    bossPhase: "recover",
    bossAxis: null,
    rageAxis: null,
    gimmick: data.gimmick,
    seals: 0,
    safeCells: [],
    scars: [],
    enraged: false,
  };
  state.enemies.push(fresh);
  beginBossPattern(fresh, true);
  addBurst(q.x, q.y, "#ff5577", 42);
}

function updateBossRage(e) {
  e.enraged = e.hp * 2 <= e.maxHp || state.wave - e.bornWave >= BOSS_RAGE_TURNS;
}

function sealBoss(e, first) {
  if (!first) bossRelocate(e);
  e.bossPhase = "sealed";
  const seals = first ? 4 : 3;
  e.seals = e.sealMax = BOSS_TYPES[e.bossType || e.type].gimmick === "crown" ? 2 : seals;
  e.resealed = !first;
}

function announceJudgement(e, first) {
  if (!first) bossRelocate(e);
  e.bossPhase = "sanctuary";
  e.safeCells = [];
  e.anchors = [];
  e.trials = (e.trials || 0) + 1;
}

// The line never runs the same way twice in a row.
function announceDash(e, first) {
  const axes = PATTERN_AXES[e.gimmick];
  const fresh = axes.filter((axis) => axis !== e.lastAxis);
  const aimed = fresh.filter((axis) => isOnAxis(e, axis));
  const pool = aimed.length ? aimed : fresh;
  const axis = pool[Math.floor(Math.random() * pool.length)];
  if (!first) bossRelocate(e, axis);
  e.bossPhase = "telegraph";
  e.bossAxis = e.lastAxis = axis;
  e.rageAxis = e.enraged ? axes.find((other) => other !== axis) : null;
  bossDashStep(e);
}

const ANNOUNCE = { blood: sealBoss, sanctuary: announceJudgement, charge: announceDash, void: announceDash };

function beginBossPattern(e, first = false) {
  delete e.openTurns;
  if (!first) updateBossRage(e);
  if (BOSS_TYPES[e.bossType || e.type].gimmick === "crown") {
    e.step = (e.step ?? -1) + 1;
    e.gimmick = BOSS_PATTERNS[e.step % BOSS_PATTERNS.length];
  }
  e.bossAxis = e.rageAxis = e.dash = null;
  ANNOUNCE[e.gimmick](e, first);
}

function landBoss(e, cell) {
  if (!cell || (cell.x === e.x && cell.y === e.y)) return;
  state.enemyTrail.push({ x1: e.x, y1: e.y, x2: cell.x, y2: cell.y, boss: true });
  e.x = cell.x;
  e.y = cell.y;
}

function resolveBossDash(e) {
  const { cells, crash } = bossDash(e);
  const free = (cell) =>
    !terrainAt(cell.x, cell.y) &&
    !playerOn(cell.x, cell.y) &&
    !state.enemies.some((other) => other !== e && other.x === cell.x && other.y === cell.y);
  if (crash?.victim) {
    state.enemies = state.enemies.filter((other) => other !== crash.victim);
    addBurst(crash.x, crash.y, "#ff9f43", 26);
  }
  const from = { x: e.x, y: e.y };
  const stop = cells.findLastIndex((cell) => free(cell) && !isWall(cell.x, cell.y));
  landBoss(e, cells[stop]);
  if (e.gimmick === "void" && stop >= 0)
    e.scars = [
      ...(e.scars || []),
      ...[from, ...cells.slice(0, stop)]
        .filter((cell) => free(cell) && !state.items.some((item) => item.x === cell.x && item.y === cell.y))
        .map((cell) => ({ ...cell, until: state.wave + BOSS_SCAR_TURNS })),
    ];
  // Luring a charge into a wall or an enemy costs the boss one health, but never the last one.
  if (crash) {
    e.hp = Math.max(1, e.hp - 1);
    addBurst(e.x, e.y, "#ffd166", 40);
  }
}

// Closed cells open again only after the attack, so it ends exactly where it was announced.
export function advanceBoss(shielded = false) {
  const e = currentBoss();
  const strike = e ? resolveBossTurn(e, shielded) : null;
  if (e?.scars?.length) e.scars = e.scars.filter((cell) => cell.until > state.wave);
  return strike;
}

// The first seal is harmless. Later, or when left too long, a line comes every other turn.
function holdSeal(e) {
  updateBossRage(e);
  const attacks = !e.bossAxis && (e.resealed || e.enraged);
  e.bossAxis = attacks
    ? ALL_AXES.find((axis) => isOnAxis(e, axis)) || ALL_AXES[Math.floor(Math.random() * ALL_AXES.length)]
    : null;
}

// After a judgement the boss lands where a player standing on a gold SAFE cell can strike it.
function appearAtAnchor(e) {
  const players = party.session ? party.session.roster : [state.player];
  const open = (e.anchors || []).filter(
    ({ land }) =>
      !terrainAt(land.x, land.y) &&
      !isWall(land.x, land.y) &&
      !playerOn(land.x, land.y) &&
      !state.enemies.some((other) => other !== e && other.x === land.x && other.y === land.y),
  );
  const taken = open.find((gold) => {
    const p = players[gold.slot];
    return p?.alive !== false && p?.x === gold.x && p?.y === gold.y;
  });
  landBoss(e, (taken || open[0])?.land);
}

// BLOOD QUEEN stays open after a hit until her seals come back; the others close.
function staysOpen(e) {
  const blood = e.gimmick === "blood";
  if (e.bossPhase !== "vulnerable" && !blood) return false;
  e.openTurns = (e.openTurns ?? (blood ? BLOOD_OPEN_TURNS : BOSS_OPEN_TURNS)) - 1;
  return e.openTurns > 0;
}

// `shielded`: the hit is blocked or already dealt with, so the attack ends as if it had missed.
function resolveBossTurn(e, shielded) {
  if (!shielded && bossWouldHit(e))
    return { boss: e, from: { x: e.x, y: e.y }, sanctuary: e.bossPhase === "sanctuary" };
  if (e.bossPhase === "sealed") holdSeal(e);
  else if (e.bossPhase === "sanctuary" || e.bossPhase === "telegraph") {
    if (e.bossPhase === "telegraph") resolveBossDash(e);
    else appearAtAnchor(e);
    e.bossPhase = "vulnerable";
    addBurst(e.x, e.y, "#53f0e4", 34);
  } else if (staysOpen(e)) e.bossPhase = "vulnerable";
  else beginBossPattern(e);
  return null;
}
