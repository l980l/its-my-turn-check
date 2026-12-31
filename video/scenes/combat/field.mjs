import { at, scene, open, hit, pass, retreat, sweep, check, alive } from "./lib.mjs";

const wall = (cells) => cells.map(([x, y]) => ({ x, y, type: "wall" }));

export default [
  scene(
    "item-aegis",
    "KING'S AEGIS",
    {
      piece: "queen",
      items: [{ x: 1, y: 0, type: "aegis" }],
      enemies: at(1, 0, [
        [3, 0],
        [0, -3, "knight"],
        [3, -2, "rook"],
        [-2, 3, "bishop"],
        [3, 3, "queen"],
      ]),
    },
    async (t) => {
      await pass(t, 1, 0, { mark: "pickup", enemyMark: "block1", rest: 750 });
      await check(t, "S.invincibleBeats === 1", "no aegis");
      const m = await t.ev(
        `(() => { const S = __S; return S.moves.find((m) => Math.abs(m.x - S.player.x) + Math.abs(m.y - S.player.y) === 1 && !S.enemies.some((e) => e.x === m.x && e.y === m.y)); })()`,
      );
      await pass(t, m.x, m.y, { enemyMark: "block2", rest: 650 });
      await sweep(t, 3);
    },
    { lead: 800 },
  ),
  scene(
    "item-stride",
    "LONG STRIDE RUNE",
    {
      piece: "rook",
      items: [{ x: 0, y: -1, type: "stride" }],
      enemies: at(0, 0, [
        [6, -1, "pawn"],
        [6, 4, "pawn"],
        [-7, 1, "pawn"],
      ]),
    },
    async (t) => {
      await pass(t, 0, -1, { mark: "pickup", rest: 900 });
      await check(t, "S.rangeBoostMoves === 3", "no rune");
      for (let i = 1; i <= 2; i++) {
        const e = await t.ev(
          `(() => { const S = __S, p = S.player, far = (e) => Math.abs(e.x - p.x) + Math.abs(e.y - p.y); return S.enemies.filter((e) => S.moves.some((m) => m.x === e.x && m.y === e.y)).sort((a, b) => far(b) - far(a)).map((e) => ({ x: e.x, y: e.y, far: far(e) }))[0]; })()`,
        );
        if (!e) throw new Error("no target in reach");
        await hit(t, e.x, e.y, { mark: `far${i}`, gone: 1, time: 550, rest: 600 });
        if (i === 1 && e.far < 4) throw new Error("not a long move");
      }
    },
    { lead: 800 },
  ),
  scene(
    "item-necklace",
    "SILVER NECKLACE",
    {
      piece: "knight",
      items: [{ x: 1, y: -2, type: "necklace" }],
      enemies: at(0, 0, [
        [5, -1, "pawn"],
        [6, 1, "knight"],
        [4, 1, "pawn"],
      ]),
    },
    async (t) => {
      await hit(t, 1, -2, { mark: "pickup", gone: 0, rest: 700 });
      await check(t, `S.extendedMoves === 1 && S.phase === "player"`, "no necklace");
      await hit(t, 2, 0, { mark: "free", gone: 0, rest: 700 });
      await check(t, `S.extendedMoves === 0 && S.phase === "player"`, "the turn ended");
      await hit(t, 4, 1, { mark: "kill", gone: 1 });
    },
    { lead: 800 },
  ),
  scene(
    "item-judgement",
    "JUDGEMENT",
    {
      piece: "queen",
      items: [{ x: 2, y: 0, type: "judgement" }],
      enemies: at(0, 0, [
        [5, -3],
        [6, 0, "knight"],
        [5, 3],
        [-3, -3],
        [-4, 0, "bishop", 2],
        [-3, 3],
        [0, -3, "rook", 3],
        [0, 3, "knight"],
        [7, -2, "queen", 4],
        [-6, 2],
        [-6, -2],
        [3, -2],
        [3, 2, "knight", 2],
      ]),
    },
    async (t) => {
      await hit(t, 2, 0, { mark: "judgement", gone: 9, rest: 900 });
    },
    { lead: 900, hold: 1300 },
  ),
  scene(
    "item-chest",
    "TREASURE CHEST",
    {
      piece: "queen",
      wave: 68,
      score: 91200,
      items: [{ x: 3, y: -2, type: "chest" }],
      enemies: at(0, 0, [
        [-6, 0],
        [-5, 3, "knight"],
        [3, 0],
      ]),
    },
    async (t) => {
      const before = await t.ev("__S.score");
      await hit(t, 3, 0, { gone: 1 });
      await hit(t, 3, -2, { mark: "chest", gone: 0, rest: 700 });
      await check(t, `S.score >= ${before} + 6800`, "no bonus");
    },
    { lead: 800 },
  ),
  scene(
    "terrain-wall",
    "지형 · 벽",
    {
      piece: "rook",
      terrain: wall([
        [2, 0],
        [2, -1],
        [2, 1],
        [-2, -2],
        [-1, -2],
        [5, -3],
      ]),
      enemies: at(0, 0, [
        [4, 0, "rook", 2],
        [0, -4],
      ]),
    },
    async (t) => {
      await t.move({ cell: [1, 0] }, 500);
      await t.move({ cell: [3, 0] }, 400);
      t.mark("blocked");
      await t.wait(700);
      await check(t, "!S.moves.some((m) => m.x >= 2 && m.y === 0)", "the wall did not block");
      await pass(t, 0, 1, { enemyMark: "enemy", rest: 700 });
      await retreat(t, { enemyMark: "enemy2", rest: 500 });
      await t.move({ x: 640, y: 620 }, 350);
    },
    { lead: 700 },
  ),
  scene(
    "terrain-amplifier",
    "지형 · 증폭 지대",
    {
      piece: "rook",
      terrain: at(0, 0, [
        [1, 0],
        [1, 1],
        [2, 1],
      ]).map((c) => ({ x: c.x, y: c.y, type: "amplifier" })),
      enemies: at(0, 0, [
        [5, 0, "knight", 1],
        [1, -5],
        [-6, 2],
      ]),
    },
    async (t) => {
      await check(t, "S.moveReach.x === 3", "reach 3 expected");
      await pass(t, 1, 0, { mark: "amplify", rest: 1000 });
      await check(t, "S.moveReach.x === 4", "no amplification");
      const e = await t.ev(
        `(() => { const S = __S; const e = S.enemies.find((e) => S.moves.some((m) => m.x === e.x && m.y === e.y)); return e && { x: e.x, y: e.y }; })()`,
      );
      if (e) await hit(t, e.x, e.y, { mark: "kill", gone: 1 });
      else throw new Error("no target in reach");
    },
    { lead: 800 },
  ),
  scene(
    "terrain-inhibitor",
    "지형 · 감쇠 지대",
    {
      piece: "queen",
      terrain: at(0, 0, [
        [2, 0],
        [2, 1],
        [3, 0],
        [3, 1],
      ]).map((c) => ({ x: c.x, y: c.y, type: "inhibitor" })),
      enemies: at(0, 0, [
        [8, 0],
        [2, -6],
        [-6, 0],
      ]),
    },
    async (t) => {
      await check(t, "S.moveReach.x === 3", "reach 3 expected");
      await pass(t, 2, 0, { mark: "inhibit", rest: 1200 });
      await check(t, "S.moveReach.x === 2", "no inhibition");
      await retreat(t, { mark: "leave", rest: 800 });
      await check(t, "S.moveReach.x === 3 || G.terrainAt(p.x, p.y)", "still inhibited");
    },
    { lead: 800 },
  ),
  scene(
    "terrain-wormhole",
    "지형 · 웜홀",
    {
      piece: "queen",
      terrain: [
        { x: 2, y: 0, type: "wormhole", pair: 1 },
        { x: -5, y: -2, type: "wormhole", pair: 1 },
      ],
      traits: { shockwave: 3 },
      enemies: at(-5, -2, [
        [0, 0, "rook"],
        [-1, 0],
        [0, 1, "knight"],
        [1, -1],
        [1, 1],
      ]),
    },
    async (t) => {
      await hit(t, 2, 0, { mark: "warp", rest: 1000, time: 600 });
      await check(t, "p.x === -5 && p.y === -2 && S.chain > 0", "no warp");
      await sweep(t, 2);
    },
    { lead: 1000 },
  ),
  {
    id: "risk",
    title: "위험한 계약",
    seed: 21,
    view: "close",
    async run(t) {
      await open(t, {
        piece: "queen",
        wave: 19,
        score: 9800,
        level: 14,
        elapsedPlaySeconds: 2100,
        traits: { shockwave: 3, diagonalBurst: 2 },
        enemies: at(0, 0, [
          [4, -1],
          [5, 1, "knight"],
          [-5, 2],
          [5, -3],
        ]),
      });
      await t.wait(700);
      const m = { x: -1, y: 0 };
      await hit(t, m.x, m.y, { rest: 0 });
      await t.until(`__S.phase === "risk"`, 4000);
      t.mark("offer");
      await t.wait(1900);
      await t.ev("window.__noSpawn = false, true");
      await t.click("#riskAccept", { time: 600 });
      t.mark("accept");
      await t.wait(700);
      await check(t, "S.riskBeats === 10", "the contract was not accepted");
      for (let i = 1; i <= 3; i++) {
        await sweep(t, 2, { mark: `kill${i}-` });
        await retreat(t, { rest: 350 });
      }
      await check(t, "S.riskBeats === 7", "the contract chip did not count down");
      await t.wait(1200);
      await alive(t);
    },
  },
];
