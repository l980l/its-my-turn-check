const assert = require("node:assert/strict");
const { createGameHarness } = require("./game-harness.cjs");

const h = createGameHarness({ seed: 5 });
const { game } = h;
const { S } = game;
const hint = () => game.ui.hint.textContent;
const foe = (x, y) => ({ x, y, type: "pawn", hp: 1, maxHp: 1, enemyTraits: [] });
function start(kind, { wave = 30, x = 0, y = 0, piece = "queen" } = {}) {
  h.reset({ phase: "player" });
  Object.assign(S, { wave, grace: 0, enemies: [], items: [], terrain: [] });
  Object.assign(S.player, { x, y, piece });
  game.spawnBoss(kind);
  return game.boss();
}
// One enemy turn. Newcomers are removed so that only what the test placed is on the board.
function next(keep = []) {
  Object.assign(S, { grace: 0, riskBeats: 0, phase: "enemy" });
  S.wave += S.wave % 20 === 19 ? 1 : 0; // no contract offers
  game.enemyBeat();
  S.enemies = S.enemies.filter((e) => e.boss || keep.includes(e));
  S.items = [];
  S.terrain = S.terrain.filter((t) => t.keep);
  return game.boss();
}
const put = (b, x, y, axis) => {
  Object.assign(b, { x, y, bossAxis: axis, rageAxis: null, dash: null });
};
const strike = (b, combo = 1) => game.damageEnemies([b], combo, new Set());

// Health, and tougher rounds later on.
for (const [kind, hp] of [
  ["rook", 3],
  ["bloodQueen", 4],
  ["bishop", 4],
  ["checkmateBishop", 4],
  ["queen", 4],
])
  assert.equal(start(kind).maxHp, hp, kind);
assert.equal(start("rook", { wave: 150 }).maxHp, 3, "the fifth boss still belongs to the first round");
assert.equal(start("rook", { wave: 180 }).maxHp, 4, "second round");
assert.equal(start("rook", { wave: 900 }).maxHp, 6, "growth stops at three");

// The first four come in any order, CROWN QUEEN last.
const firsts = new Set();
for (let i = 0; i < 40; i++) {
  h.reset();
  assert.equal(S.bossOrder.at(-1), "queen");
  assert.equal(new Set(S.bossOrder).size, 5);
  firsts.add(S.bossOrder[0]);
}
assert.equal(firsts.size, 4);

// IRON ROOK: a charge along the arrow.
let b = start("rook");
put(b, -3, 0, "row");
assert.equal(game.bossHits(b, { x: 1, y: 0 }), true, "in its path");
assert.equal(game.bossHits(b, { x: 2, y: 0 }), false, "it stops just past where the player was");
assert.equal(game.bossHits(b, { x: -4, y: 0 }), false, "behind it");
S.player.y = 2;
b = next();
assert.deepEqual([b.x, b.y, b.hp, b.bossPhase], [1, 0, 3, "vulnerable"], "a miss opens it at the end of the charge");
b = start("rook");
put(b, -3, 0, "row");
S.player.x = 2;
S.player.y = 0;
const shield = foe(0, 0);
S.enemies.push(shield);
assert.equal(game.bossHits(b), false, "an enemy in between takes the charge");
b = next([shield]);
assert.deepEqual([b.x, b.y, b.hp], [0, 0, 2], "crashing costs one health");
assert.ok(!S.enemies.includes(shield), "and crushes the enemy");
b = start("rook");
put(b, -3, 0, "row");
S.terrain = [{ x: -1, y: 0, type: "wall", keep: true }];
b.hp = 1;
b = next();
assert.deepEqual([b.x, b.hp], [-2, 1], "a wall stops it; a crash never takes the last health");

// Open for two turns; one hit closes it; lines alternate; rage.
const at = [b.x, b.y];
b = next();
assert.equal(b.bossPhase, "vulnerable");
assert.deepEqual([b.x, b.y], at);
assert.match(hint(), /마지막 기회/);
let axis = b.lastAxis;
b = next();
assert.equal(b.bossPhase, "telegraph");
assert.notEqual(b.bossAxis, axis, "the line turns every time");
assert.ok(b.enraged && b.rageAxis);
for (let i = 0; i < 12; i++) {
  axis = b.lastAxis;
  b.bossPhase = "recover";
  b.openTurns = 1;
  b.hp = b.maxHp;
  b = next();
  assert.notEqual(b.bossAxis, axis, "never the same way twice in a row");
}
b = start("bishop");
b.bossPhase = "vulnerable";
strike(b, 5);
assert.deepEqual([b.hp, b.bossPhase], [3, "recover"], "five in a row counting this hit is still one");
b.bossPhase = "vulnerable";
strike(b, 6);
assert.equal(b.hp, 1, "after five kills a hit takes two");
b = start("rook");
S.wave = 45;
b.bossPhase = "recover";
b = next();
assert.ok(b.enraged, "rages after 15 turns even at full health");

// VOID BISHOP: the cells it crossed stay closed for six turns, for everyone.
b = start("bishop");
put(b, -3, -3, "diagDown");
S.player.x = 0;
S.player.y = 1;
assert.equal(game.bossHits(b, { x: 40, y: 40 }), true, "its line has no end");
b = next();
assert.deepEqual([b.x, b.y], [2, 2]);
assert.deepEqual([...b.scars.map((c) => c.x)], [-3, -2, -1, 0, 1]);
game.moves();
assert.ok(
  !S.moves.some((m) => m.x === 0 && m.y === 0) && S.moves.some((m) => m.x === 1 && m.y === 0),
  "closed cells cannot be entered",
);
const until = b.scars[0].until;
while (S.wave < until) {
  S.player.x = 30;
  S.player.y = -7;
  b = next();
}
assert.ok(!b.scars.some((c) => c.until <= S.wave), "and open again");

// A charge ends where it was announced, even when the closed cell that stops it is due to open.
b = start("queen");
S.wave = 40;
put(b, -2, 0, "row");
b.dash = { axis: "row", sign: 1, length: 5 };
b.scars = [{ x: 1, y: 0, until: 41 }];
S.player.x = 3;
S.player.y = 0;
assert.equal(game.bossHits(b), false);
b = next();
assert.deepEqual(
  [S.phase, b.x, b.hp, b.scars.length],
  ["player", 0, 3, 0],
  "it crashes into the closed cell, which then opens",
);

// A dash never leaves the boss on a closed cell, where nobody could reach it.
b = start("bishop");
put(b, -3, -3, "diagDown");
S.player.x = 0;
S.player.y = 1;
b.scars = [{ x: 2, y: 2, until: 99 }];
b = next();
assert.deepEqual([b.x, b.y], [1, 1]);
b = start("bishop");
put(b, -3, -3, "diagDown");
b.dash = { axis: "diagDown", sign: 1, length: 2 };
S.player.x = 9;
S.player.y = 4;
const plugs = [foe(-2, -2), foe(-1, -1)];
S.enemies.push(...plugs);
b = next(plugs);
assert.deepEqual([b.x, b.y, b.scars.length], [-3, -3, 0], "no room: it stays and closes nothing");

// Half health, not more.
for (const [max, hp, rage] of [
  [3, 2, false],
  [3, 1, true],
  [4, 2, true],
]) {
  b = start("rook");
  Object.assign(b, { maxHp: max, hp, bossPhase: "recover" });
  b = next();
  assert.equal(b.enraged, rage, `${hp}/${max}`);
}

// BLOOD QUEEN: three open turns with a hit each, then new seals and lines.
b = start("bloodQueen");
S.player.x = 9;
S.player.y = 4;
assert.deepEqual([b.bossPhase, b.seals], ["sealed", 4]);
b = next();
assert.equal(b.bossAxis, null, "the first seal is harmless");
const four = [1, 2, 3, 4].map((i) => foe(20 + i, 0));
S.enemies.push(...four);
game.damageEnemies(four, 1, new Set());
assert.equal(b.bossPhase, "vulnerable");
strike(b);
assert.equal(b.hp, 3);
strike(b);
assert.equal(b.hp, 3, "one hit a turn");
b = next();
assert.equal(b.bossPhase, "vulnerable", "open again next turn");
strike(b);
b = next();
assert.equal(b.bossPhase, "vulnerable");
b = next();
assert.deepEqual([b.bossPhase, b.seals], ["sealed", 3], "new seals after three turns");
b = next();
assert.ok(b.bossAxis, "now it attacks while sealed");
S.player.x = b.x + 9;
S.player.y = b.y + 4;
b = next();
assert.equal(b.bossAxis, null, "every other turn");

// CHECKMATE BISHOP: fewer SAFE cells each time; the gold one leads straight to a hit.
b = start("checkmateBishop");
game.moves();
const counts = [];
for (let trial = 1; trial <= 3; trial++) {
  if (trial > 1) {
    b.bossPhase = "recover";
    b.hp = b.maxHp;
    b.bornWave = S.wave;
    S.camera = { x: S.player.x, y: S.player.y };
    b = next();
  } else {
    S.phase = "player";
    game.chooseSafeCells(b);
  }
  assert.equal(b.bossPhase, "sanctuary");
  counts.push(b.safeCells.length / S.moves.length);
  assert.equal(game.bossHits(b, { x: 99, y: 99 }), true);
  Object.assign(S.player, { x: b.anchors[0].x, y: b.anchors[0].y });
  assert.equal(game.bossHits(b), false);
  b = next();
  assert.equal(b.bossPhase, "vulnerable");
  assert.ok(
    S.moves.some((m) => m.x === b.x && m.y === b.y),
    "the boss is in reach from the gold cell",
  );
}
assert.ok(counts[0] > counts[1] && counts[1] > counts[2], `SAFE cells shrink: ${counts}`);

// CROWN QUEEN goes through the four fights in turn.
b = start("queen");
const seen = [b.gimmick];
for (let i = 0; i < 4; i++) {
  b.bossPhase = "recover";
  b.openTurns = 1;
  S.player.x = b.x + 30;
  S.player.y = b.y + 7;
  b = next();
  seen.push(b.gimmick);
}
assert.deepEqual(seen, ["charge", "blood", "void", "sanctuary", "charge"]);

// A hit blocked by KING'S AEGIS ends the attack like a miss, so it does not simply repeat.
for (const kind of ["rook", "checkmateBishop"]) {
  b = start(kind);
  if (kind === "rook") {
    put(b, -3, 0, "row");
  } else {
    game.moves();
    game.chooseSafeCells(b);
  }
  assert.equal(game.bossHits(b), true, kind);
  S.invincibleBeats = 2;
  b = next();
  assert.deepEqual([S.phase, b.bossPhase], ["player", "vulnerable"], kind);
  assert.ok(b.x !== S.player.x || b.y !== S.player.y, "it never lands on the player");
}

// Left alone for 30 turns, a boss gives way without a reward.
b = start("rook");
S.wave = 59;
b.bossPhase = "recover";
S.bossOrder = ["rook", "bloodQueen", "bishop", "checkmateBishop", "queen"];
const score = S.score;
S.phase = "enemy";
S.grace = 9;
game.enemyBeat();
assert.deepEqual([...S.enemies.filter((e) => e.boss).map((e) => e.bossName)], ["BLOOD QUEEN"]);
assert.equal(S.score, score);
b = start("rook", { wave: 40 });
game.spawnBoss("queen");
assert.equal(game.boss().bossName, "IRON ROOK", "a recent boss stays");

// Every piece can dodge a dash and still reach the boss while it is open, without traits or kills.
for (const kind of ["rook", "bishop"])
  for (const piece of ["queen", "rook", "bishop", "knight", "king"])
    for (const rage of [false, true]) {
      let n = 0;
      let ok = 0;
      for (let dx = -4; dx <= 4; dx++)
        for (let dy = -4; dy <= 4; dy++) {
          if (Math.abs(dx) + Math.abs(dy) < 3 || Math.abs(dx) + Math.abs(dy) > 4) continue;
          for (const [main, other] of kind === "rook"
            ? [
                ["row", "column"],
                ["column", "row"],
              ]
            : [
                ["diagDown", "diagUp"],
                ["diagUp", "diagDown"],
              ]) {
            const set = () => {
              const e = start(kind, { piece });
              put(e, dx, dy, main);
              if (rage) e.rageAxis = other;
              game.moves();
              return e;
            };
            let e = set();
            n++;
            const reach = () => S.moves.some((m) => m.x === e.x && m.y === e.y);
            if (
              S.moves
                .filter((m) => !game.bossHits(e, m))
                .some((m) => {
                  e = set();
                  Object.assign(S.player, { x: m.x, y: m.y });
                  e = next();
                  game.moves();
                  if (reach()) return true;
                  const from = { x: m.x, y: m.y };
                  return S.moves.some((q) => {
                    Object.assign(S.player, { x: q.x, y: q.y });
                    game.moves();
                    const hit = reach();
                    Object.assign(S.player, from);
                    return hit;
                  });
                })
            )
              ok++;
          }
        }
      if (process.env.SHOW) console.log(kind, piece, rage ? "rage" : "", `${Math.round((100 * ok) / n)}%`);
      assert.ok(ok / n >= 0.7, `${piece} against ${kind}${rage ? " in rage" : ""}: ${ok}/${n}`);
    }
console.log(
  "PASS boss rules: five fights, open turns, chain damage, rage, rounds, order, replacement, reach for every piece.",
);
