import { alive, at, open, scene, stage, hit, pass, retreat, sweep, check, bossFight } from "./lib.mjs";

const boss = (id, title, options, extra = {}) =>
  scene(
    `boss-${id}`,
    `보스 · ${title}`,
    { piece: "queen", wave: 31, score: 42800, traits: { shockwave: 2, longStride: 1 }, ...options },
    async (t) => {
      const result = await bossFight(t);
      if (extra.hits && result.hits < extra.hits) throw new Error("too few hits");
    },
    { lead: 500, hold: 1500, ...extra },
  );

export default [
  scene(
    "enemy-pieces",
    "적 기물 6종",
    {
      piece: "queen",
      wave: 25,
      enemies: at(0, 0, [
        [-7, -3, "pawn", 1],
        [-4, -4, "knight", 2],
        [7, 3, "bishop", 3],
        [7, -2, "rook", 4],
        [-7, 3, "queen", 5],
        [1, 4, "king", 6],
      ]),
    },
    async (t) => {
      for (let i = 1; i <= 4; i++) await retreat(t, { enemyMark: `enemy${i}`, rest: 650 });
    },
    { lead: 1000 },
  ),
  scene(
    "enemy-guardian",
    "적 특성 · 수호",
    {
      piece: "queen",
      traits: { shockwave: 5 },
      enemies: [
        { x: 1, y: 0, type: "rook", traits: ["guardian"] },
        ...at(1, 0, [
          [1, -1],
          [1, 0, "knight"],
          [1, 1],
          [0, -1, "bishop"],
          [0, 1, "bishop"],
          [-1, -1],
          [-1, 1],
        ]),
        { x: 3, y: 0 },
      ],
    },
    async (t) => {
      await hit(t, 3, 0, { mark: "blocked", gone: 1, rest: 1100 });
      await hit(t, 1, 0, { mark: "guardian", gone: 6 });
    },
    { lead: 1000, hold: 1300 },
  ),
  scene(
    "enemy-ember",
    "적 특성 · 잔불",
    {
      piece: "queen",
      enemies: [
        { x: 2, y: 0, type: "knight", traits: ["ember"] },
        { x: 2, y: -2, type: "bishop", traits: ["ember"] },
        { x: 6, y: 1 },
        { x: 7, y: -2 },
      ],
    },
    async (t) => {
      await hit(t, 2, 0, { mark: "kill", gone: 1 });
      await hit(t, 2, -2, { gone: 1, rest: 800 });
      await check(t, "S.emberHazards.length === 2", "no embers");
      await pass(t, -1, -2, { mark: "escape", enemyMark: "explode", rest: 900 });
      await check(t, "S.emberHazards.length === 0", "embers did not explode");
    },
    { lead: 900 },
  ),
  scene(
    "enemy-healer",
    "적 특성 · 치유",
    {
      piece: "queen",
      traits: { longStride: 3 },
      enemies: [
        { x: 5, y: 0, type: "pawn", traits: ["healer"], hp: 1 },
        { x: 4, y: -1, type: "pawn", hp: 1, maxHp: 5 },
        { x: 5, y: 2, type: "pawn", hp: 2, maxHp: 4 },
      ],
    },
    async (t) => {
      const total = "S.enemies.reduce((n, e) => n + e.hp, 0)";
      await pass(t, -1, 0, { enemyMark: "heal1", rest: 850 });
      await check(t, `${total} === 5`, "no heal 1");
      await retreat(t, { enemyMark: "heal2", rest: 850 });
      await check(t, `${total} === 6`, "no heal 2");
      const healer = `(() => { const S = __S, e = S.enemies.find((e) => EnemyTraits.has(e, "healer")); return S.moves.some((m) => m.x === e.x && m.y === e.y) && { x: e.x, y: e.y }; })()`;
      let h;
      for (let i = 0; !(h = await t.ev(healer)); i++) {
        if (i > 3) throw new Error("the healer stayed out of reach");
        // Stand safely where the healer will step into a queen line.
        const m = await t.ev(
          `(() => { const S = __S, G = __G, e = S.enemies.find((e) => EnemyTraits.has(e, "healer")); return S.moves.find((m) => { const n = G.projectedToward(e, m, S.enemies), dx = Math.abs(n.x - m.x), dy = Math.abs(n.y - m.y); return !S.enemies.some((o) => o.x === m.x && o.y === m.y) && !G.projectedEnemyCapture(m) && dy < 4 && dx < 5 && (dx === dy || !dx || !dy); }); })()`,
        );
        if (m) await pass(t, m.x, m.y, { rest: 400 });
        else await retreat(t, { rest: 300 });
      }
      await hit(t, h.x, h.y, { mark: "kill", gone: 1 });
    },
    { lead: 900 },
  ),
  scene(
    "enemy-split",
    "적 특성 · 분열",
    { piece: "queen", enemies: [{ x: 2, y: 0, type: "rook", traits: ["split"] }] },
    async (t) => {
      await hit(t, 2, 0, { mark: "split", rest: 900 });
      await check(t, "S.enemies.length === 2", "no split");
      let n = 1;
      while (await t.ev("__S.enemies.length")) {
        const kids = await t.ev("__S.enemies.length");
        await sweep(t, 1, { rest: n < 2 ? 700 : 260, mark: `kill${n++}` });
        if (n > 9 || kids > 5) throw new Error("split never ended");
      }
      await check(t, "S.kills === 168", "seven kills expected");
    },
    { lead: 900 },
  ),

  boss("rook", "IRON ROOK", {
    boss: { kind: "rook", x: 4, y: 0, hp: 3, bossAxis: "row", dash: { axis: "row", sign: -1, length: 5 } },
    enemies: at(0, 0, [
      [2, 0],
      [-7, 2, "knight"],
    ]),
  }),
  boss("bloodQueen", "BLOOD QUEEN", {
    boss: { kind: "bloodQueen", x: 3, y: -1, hp: 3 },
    enemies: at(0, 0, [
      [-2, 0],
      [-2, -2],
      [0, -2, "knight"],
      [2, 2, "knight"],
      [0, 2],
      [-4, 2],
    ]),
  }),
  boss("bishop", "VOID BISHOP", {
    boss: { kind: "bishop", x: 3, y: -3, hp: 2, bossAxis: "diagUp", dash: { axis: "diagUp", sign: -1, length: 4 } },
    enemies: at(0, 0, [
      [-7, -2],
      [-6, 3, "knight"],
    ]),
  }),
  boss("checkmateBishop", "CHECKMATE BISHOP", {
    boss: { kind: "checkmateBishop", x: 3, y: -1, hp: 2 },
    enemies: at(0, 0, [
      [-7, 1],
      [-6, -3, "knight"],
    ]),
  }),
  boss("queen", "CROWN QUEEN", {
    boss: { kind: "queen", x: 3, y: 0, hp: 3, bossAxis: "row", dash: { axis: "row", sign: -1, length: 4 } },
    enemies: at(0, 0, [
      [-6, -2],
      [-7, 3, "knight"],
      [-5, 0],
      [-4, 4],
    ]),
  }),
  // Her four attacks one after another, a fresh board for each. In a real fight they come in this order, but a full round takes far too long to film.
  {
    id: "boss-queen-patterns",
    title: "보스 · CROWN QUEEN의 네 공격",
    seed: 7,
    view: "close",
    async run(t) {
      const FORMS = [
        [
          "charge",
          { x: 4, y: 0, bossPhase: "telegraph", bossAxis: "row", dash: { axis: "row", sign: -1, length: 5 } },
          [
            [-6, -2],
            [-7, 3, "knight"],
          ],
        ],
        [
          "blood",
          { x: 3, y: -1, bossPhase: "sealed", seals: 2, sealMax: 2, bossAxis: null, dash: null },
          [
            [-2, 0],
            [-2, -2, "knight"],
            [-6, 3],
          ],
        ],
        [
          "void",
          { x: 3, y: -3, bossPhase: "telegraph", bossAxis: "diagUp", dash: { axis: "diagUp", sign: -1, length: 4 } },
          [
            [-7, -2],
            [-6, 3, "knight"],
          ],
        ],
        [
          "sanctuary",
          { x: 3, y: -1, bossPhase: "sanctuary", safeCells: [], anchors: [], trials: 1, bossAxis: null, dash: null },
          [
            [-7, 1],
            [-6, -3, "knight"],
          ],
        ],
      ];
      for (const [i, [gimmick, form, cells]] of FORMS.entries()) {
        const options = {
          piece: "queen",
          wave: 31,
          score: 42800,
          traits: { longStride: 1 },
          boss: { kind: "queen", hp: 4, step: i, gimmick, ...form },
          enemies: at(0, 0, cells),
        };
        const setup = gimmick === "sanctuary" ? "G.chooseSafeCells(G.boss())" : "";
        if (i) await stage(t, options, setup);
        else await open(t, options, setup);
        await check(t, `G.boss().gimmick === "${gimmick}"`, "wrong attack");
        t.mark(gimmick);
        await t.wait(550);
        if (gimmick === "blood") {
          await hit(t, -2, 0, { gone: 1 });
          await hit(t, -2, -2, { gone: 1, rest: 0 });
        } else await retreat(t, { rest: 0 }, "strike");
        await check(t, `G.boss().bossPhase === "vulnerable"`, "she did not open");
        t.mark(`open-${gimmick}`);
        await t.wait(700);
        await alive(t);
      }
    },
  },
];
