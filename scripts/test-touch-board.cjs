"use strict";

// Touch on the board: a tap on an enemy attacks it even where its trait badge is, a held finger
// reads instead of moving, and moves beyond the screen edge are looked at before they are chosen.
const assert = require("node:assert/strict");
const { createGameHarness } = require("./game-harness.cjs");

const timers = new Map();
let nextTimer = 1;
const h = createGameHarness({ setTimeout: (run) => (timers.set(nextTimer, run), nextTimer++) });
h.context.clearTimeout = (id) => timers.delete(id);
h.context.matchMedia = (query) => ({ matches: query === "(max-width:560px)" });
const { game, elements } = h;
const canvas = elements.get("#game");
const { ui } = game;
canvas.getBoundingClientRect = () => ({ width: 390, height: 844, left: 0, top: 0 });
ui.enemyTraitTip.getBoundingClientRect = () => ({ width: 200, height: 60, left: 0, top: 0 });
game.fitBoard(true);
const finger = (type, q) =>
  canvas.handlers[`pointer${type}`]({ pointerType: "touch", pointerId: 1, clientX: q.x, clientY: q.y });
const tap = (q) => {
  finger("down", q);
  finger("up", q);
};
const hold = (q) => {
  finger("down", q);
  [...timers.values()].forEach((run) => run());
  timers.clear();
};
const fresh = (traits, enemies) => {
  const S = h.reset({ phase: "player" });
  Object.assign(S, { items: [], terrain: [], emberHazards: [], grace: 0, enemies });
  Object.assign(S.player, { x: 0, y: 0, piece: "queen", traits: Object.keys(traits), traitLevels: traits });
  S.camera = { x: 0, y: 0 };
  game.moves();
  return S;
};
const guardian = (x, y) => ({ x, y, type: "pawn", face: { x: 0, y: 1 }, hp: 1, maxHp: 1, enemyTraits: ["guardian"] });

// Every spot of the enemy's cell attacks, at the smallest and the largest cell.
for (const traits of [{}, { longStride: 5 }])
  for (const [fx, fy] of [
    [0, 0],
    [0.3, -0.3],
    [-0.3, 0.3],
  ]) {
    const S = fresh(traits, [guardian(2, -2)]);
    const q = game.pos(2, -2);
    const s = game.size();
    assert.ok(s >= 34, `cells never shrink below 34px: ${s}`);
    tap({ x: q.x + fx * s, y: q.y + fy * s });
    assert.equal(S.kills, 1, `a tap at ${fx},${fy} of a ${Math.round(s)}px cell attacks`);
  }

// Holding still opens the description and does not move; an empty move cell still moves.
let S = fresh({}, [guardian(2, -2)]);
let q = game.pos(2, -2);
hold(q);
finger("up", q);
canvas.handlers.pointerleave();
game.updateEnemyTraitTip();
assert.equal(S.kills, 0, "holding an enemy does not attack it");
assert.equal(
  ui.enemyTraitTip.classList.contains("hidden"),
  false,
  "it shows what the enemy is, and stays after the finger lifts",
);
q = game.pos(1, 0);
hold(q);
finger("up", q);
assert.equal(S.player.x, 1, "a slow tap on a plain cell still moves");
S = fresh({}, []);
finger("down", game.pos(1, 0));
finger("up", { x: game.pos(1, 0).x + 60, y: game.pos(1, 0).y });
assert.equal(S.player.x, 0, "a finger that slides away does not move");

// Long reach: the edge arrow turns the view, and the move is made on the cell itself.
S = fresh({ longStride: 5 }, []);
const far = S.moves.filter((m) => m.y === 0 && m.x > 0).sort((a, b) => b.x - a.x)[0];
const arrow = game.edgeMoveTargets().find((target) => target.m === far);
assert.ok(arrow, "the farthest move is behind an edge arrow");
tap(arrow);
assert.equal(S.player.x, 0, "tapping the arrow does not move the piece");
const run = (frames) => {
  S.beat = 1e9;
  for (let n = 0; n < frames; n++) game.tick(h.advance(16));
};
const settle = () => run(60);
run(25);
tap(arrow);
assert.equal(S.player.x, 0, "a double tap does not move while the view is sliding");
settle();
assert.ok(S.camera.x > 1, "it shifts the view");
assert.ok(!game.edgeMoveTargets().some((target) => target.m === far), "the farthest move is now on screen");
game.moves();
settle();
assert.ok(S.camera.x > 1, "recounting the moves, as a partner's suggestion does, keeps the view");
tap(game.pos(far.x, far.y));
assert.equal(S.player.x, far.x, "and can be tapped");
S.phase = "player";
settle();
assert.ok(Math.abs(S.camera.x - S.player.x) < 0.1, "the view returns to the piece");

// A press that began in the enemy turn is not a move in the next one.
S = fresh({}, []);
S.phase = "enemy";
finger("down", game.pos(1, 0));
S.phase = "player";
finger("up", game.pos(1, 0));
assert.equal(S.player.x, 0, "a press from the enemy turn does not move");

// A description opened by holding ends with its run.
S = fresh({}, [guardian(2, -2)]);
S.running = true;
q = game.pos(2, -2);
hold(q);
finger("up", q);
S = fresh({}, [guardian(2, -2)]);
game.updateEnemyTraitTip();
assert.equal(ui.enemyTraitTip.classList.contains("hidden"), true, "a new run starts without the old description");

// A boss at the bottom edge keeps its status on screen.
S = fresh({}, [
  {
    x: 0,
    y: 0,
    type: "rook",
    face: { x: 0, y: 1 },
    hp: 3,
    maxHp: 3,
    boss: true,
    bossName: "IRON ROOK",
    bossPhase: "sealed",
    seals: 4,
    safeCells: [],
  },
]);
const height = game.pos(0, 0).y * 2; // the camera starts on this cell, so it is half way down
S.camera = { x: 0, y: -(height / 2 / game.size() + 0.9) };
S.beat = 1e9;
const pen = canvas.getContext("2d");
pen.texts.length = 0;
game.draw();
const status = pen.texts.find((t) => t.text.startsWith("봉인 4"));
assert.ok(status, "the boss's status is drawn");
assert.ok(status.y <= height - 8, `inside the screen: ${status.y}`);

// An enemy's colour is its remaining hits, with no number beside it.
S = fresh(
  {},
  [1, 2, 7].map((hp, i) => ({ ...guardian(i - 1, -2), type: "rook", enemyTraits: [], hp, maxHp: 7 })),
);
S.camera = { x: 0, y: 0 };
pen.texts.length = 0;
game.draw();
const rooks = pen.texts.filter((t) => t.text.startsWith("♜"));
assert.deepEqual(
  rooks.map((t) => t.color),
  ["#ff4d6d", "#ff9f43", "#d66efd"],
  "one, two and seven hits left",
);
assert.ok(!pen.texts.some((t) => ["1", "2", "7"].includes(t.text)), "no hit count on the board");

// Landscape phones: a plain queen's three tiles set the smallest cell, and longer range goes behind the edge
// arrows instead of shrinking the cells under a finger's size.
h.context.matchMedia = (query) => ({ matches: query === "(max-height: 519px) and (min-width: 561px)" });
const cellAt = (boardHeight, reach) => {
  canvas.getBoundingClientRect = () => ({ width: 844, height: boardHeight, left: 0, top: 0 });
  game.fitBoard(true);
  S.moveReach = { x: reach, y: reach };
  return game.size();
};
assert.ok(cellAt(262, 3) >= 34, "a plain queen on a landscape phone");
assert.equal(cellAt(262, 7), 34, "a long range keeps finger-sized cells");
assert.equal(cellAt(200, 7), cellAt(200, 3), "on a very short board range still does not shrink them");

console.log(
  "touch board tests passed: badge cells attack, hold reads, edge arrows look first, cells stay 34px or larger",
);
