import { at, scene, open, hit, sweep, check, alive, retreat } from "./lib.mjs";

const synergy = (id, title, options, act, extra) =>
  scene(
    `syn-${id}`,
    `시너지 · ${title}`,
    { quiet: false, ...options },
    async (t) => {
      await act(t);
      await check(t, `S.discoveredSynergies.includes("${id}")`, "the synergy was not announced");
    },
    { lead: 900, hold: 2000, ...extra },
  );
const master = (id, title, options, act, extra) =>
  scene(`master-${id}`, `달인 · ${title}`, { traits: { [id]: 5 }, mastered: [id], ...options }, act, {
    lead: 900,
    hold: 1600,
    ...extra,
  });

// Two rings of tough enemies around a cell; every strike of a mastery hits hard enough to clear them.
const ring = (r, step = 1) => {
  const out = [];
  for (let x = -r; x <= r; x++)
    for (let y = -r; y <= r; y++)
      if (Math.max(Math.abs(x), Math.abs(y)) === r && (x + y + 9) % step === 0) out.push([x, y]);
  return out;
};
const TYPES = ["pawn", "knight", "bishop", "pawn", "rook"];
const crowd = (x, y, cells, hp = 2) =>
  at(
    x,
    y,
    cells.map(([a, b], i) => [a, b, TYPES[i % 5], typeof hp === "function" ? hp(i) : hp]),
  );

export default [
  {
    id: "cards",
    title: "보상 카드 비교",
    seed: 11,
    view: "close",
    async run(t) {
      await open(t, {
        piece: "queen",
        level: 3,
        xp: 6,
        wave: 14,
        score: 4200,
        kills: 17,
        traits: { shockwave: 1, echoBlade: 1 },
        enemies: at(0, 0, [
          [2, 0],
          [4, -2, "knight"],
          [-3, 1],
          [-3, -2, "bishop", 2],
        ]),
      });
      await t.wait(500);
      await hit(t, 2, 0, { mark: "levelup", gone: 1, rest: 1300 });
      await check(t, `S.phase === "upgrade" && S.upgradeOptions.length === 3`, "no cards");
      await t.click(".upgrade-option:nth-of-type(1) .upgrade-info");
      t.mark("detail");
      await t.wait(1500);
      await t.click("#traitReroll");
      t.mark("reroll");
      await t.wait(1300);
      await check(t, `S.traitRerolls === 1`, "reroll failed");
      await t.click(".upgrade-option:nth-of-type(2) .upgrade-info");
      await t.wait(1300);
      await t.click(".upgrade-option:nth-of-type(2) .upgrade-choice");
      t.mark("pick");
      await t.wait(300);
      await check(t, `p.traits.length === 3`, "nothing was picked");
      await t.wait(1300);
      await alive(t);
    },
  },

  synergy(
    "prismaticImpact",
    "무지개 충격",
    {
      piece: "queen",
      traits: { shockwave: 2, diagonalBurst: 2 },
      enemies: at(3, 0, [
        [0, 0],
        [1, -1],
        [1, 1],
        [0, -2, "knight"],
        [0, 2, "knight"],
        [2, 0, "rook"],
        [-1, -1],
        [-1, 1],
      ]),
    },
    (t) => hit(t, 3, 0, { mark: "synergy", gone: 8 }),
  ),
  synergy(
    "forkedEcho",
    "갈라진 잔향",
    {
      piece: "rook",
      traits: { echoBlade: 2, fork: 2 },
      enemies: at(2, 0, [
        [0, 0],
        [1, 0],
        [2, 0, "rook"],
        [2, -1, "knight"],
        [2, 1, "knight"],
        [1, -1],
        [1, 1],
        [2, 2, "bishop"],
        [2, -2, "bishop"],
      ]),
    },
    (t) => hit(t, 2, 0, { mark: "synergy", gone: 7 }),
  ),
  synergy(
    "arcCircuit",
    "연쇄 방전",
    {
      piece: "queen",
      level: 12,
      traits: { magnet: 3, chainSpark: 3 },
      enemies: at(-2, -2, [
        [0, 0],
        [-1, 0],
        [0, -1],
        [1, 0],
        [-2, 1, "knight"],
        [2, -1, "knight"],
        [-2, -2, "rook"],
        [2, 1, "bishop"],
      ]),
    },
    async (t) => {
      await hit(t, -2, -2, { mark: "synergy", gone: 6 });
      await sweep(t, 1);
    },
  ),
  synergy(
    "royalVector",
    "왕의 진군",
    {
      piece: "queen",
      traits: { longStride: 2, royalStep: 2 },
      enemies: at(0, 0, [
        [6, 0, "rook"],
        [6, -4, "knight"],
        [1, -4],
        [-4, 1],
        [3, 3, "bishop"],
      ]),
    },
    async (t) => {
      await hit(t, 6, 0, { mark: "synergy", gone: 1, time: 650 });
      await hit(t, 6, -4, { gone: 1 });
      await hit(t, 1, -4, { gone: 1 });
    },
  ),
  synergy(
    "eclipse",
    "일식",
    {
      piece: "queen",
      traits: { astralCrown: 2, echoMonarch: 2 },
      enemies: at(2, 0, [
        [0, 0],
        [2, 0],
        [1, 1],
        [-3, -3, "knight"],
        [0, -3, "bishop"],
        [3, -3, "knight"],
        [-3, 3, "knight"],
        [0, 3, "bishop"],
        [-3, 0, "rook"],
      ]),
    },
    async (t) => {
      await hit(t, 2, 0, { mark: "synergy", gone: 7 });
    },
  ),

  master(
    "shockwave",
    "초신성",
    {
      piece: "queen",
      enemies: [
        ...at(3, 0, [[0, 0]]),
        ...crowd(
          3,
          0,
          [
            ...ring(1)
              .filter(([x, y]) => x || y)
              .filter((_, i) => i !== 1),
            ...ring(2, 3),
          ],
          (i) => (i > 6 ? 1 : 2),
        ),
      ],
    },
    async (t) => {
      await hit(t, 3, 0, { mark: "strike", gone: 8, rest: 600 });
      await sweep(t, 2);
    },
  ),
  master(
    "diagonalBurst",
    "빛의 창",
    {
      piece: "bishop",
      enemies: [
        ...at(2, -2, [[0, 0]]),
        ...crowd(2, -2, [
          [1, -1],
          [1, 1],
          [-1, -1],
          [2, 2],
          [-2, -2],
          [3, 3],
          [2, -2],
          [3, -3],
          [-3, -3],
        ]),
      ],
    },
    async (t) => {
      await hit(t, 2, -2, { mark: "strike", gone: 7, rest: 700 });
    },
  ),
  // The board shows about 8 cells sideways and 4 up or down, so the longest jumps stay inside that.
  master(
    "longStride",
    "거인의 보폭",
    {
      piece: "queen",
      enemies: at(0, 0, [
        [8, 0, "rook"],
        [8, -4, "knight"],
        [0, -4],
        [4, 0, "bishop"],
        [-4, 0, "queen"],
      ]),
    },
    async (t) => {
      for (const [i, [x, y]] of [
        [8, 0],
        [8, -4],
        [0, -4],
        [4, 0],
        [-4, 0],
      ].entries())
        await hit(t, x, y, { mark: `strike${i + 1}`, gone: 1, time: i ? 480 : 650, rest: 380 });
    },
  ),
  master(
    "royalStep",
    "제왕의 행진",
    {
      piece: "king",
      enemies: at(0, 0, [
        [7, 0, "rook", 2],
        [7, -4, "queen", 2],
        [0, -4, "knight", 2],
        [-3, -1, "bishop", 2],
        [-3, 3, "rook", 2],
      ]),
    },
    async (t) => {
      for (const [i, [x, y]] of [
        [7, 0],
        [7, -4],
        [0, -4],
        [-3, -1],
        [-3, 3],
      ].entries())
        await hit(t, x, y, { mark: `strike${i + 1}`, gone: 1, time: i ? 480 : 650, rest: 380 });
    },
  ),
  master(
    "magnet",
    "극성 폭풍",
    {
      piece: "queen",
      enemies: [
        ...at(-3, 0, [[0, 0]]),
        ...crowd(
          -3,
          0,
          [
            [1, -1],
            [1, 1],
            [0, -1],
            [0, 1],
            [-1, 0],
            [-2, -2],
            [-2, 2],
            [2, -2],
            [2, 2],
            [0, -2],
          ],
          (i) => (i > 6 ? 4 : 2),
        ),
      ],
    },
    async (t) => {
      await hit(t, -3, 0, { mark: "strike", gone: 8, rest: 700 });
    },
  ),
  master(
    "chainSpark",
    "전장의 통찰",
    {
      piece: "queen",
      level: 12,
      xp: 0,
      enemies: at(0, 0, [
        [2, 0],
        [2, -2, "knight"],
        [0, -2],
        [-2, -2, "knight"],
        [-2, 0],
        [-2, 2, "knight"],
      ]),
    },
    async (t) => {
      for (const [i, [x, y]] of [
        [2, 0],
        [2, -2],
        [0, -2],
        [-2, -2],
        [-2, 0],
        [-2, 2],
      ].entries())
        await hit(t, x, y, {
          gone: 1,
          time: 280,
          rest: i % 2 ? 420 : 200,
          mark: i % 2 ? `spark${(i + 1) / 2}` : undefined,
        });
      await check(t, "p.xp === 15", "mastered XP");
    },
  ),
  master(
    "echoBlade",
    "메아리 칼날",
    {
      piece: "rook",
      enemies: [
        ...at(2, 0, [
          [0, 0],
          [0, -3],
          [-2, -3],
        ]),
        ...crowd(2, 0, [
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
        ]),
        ...crowd(0, -3, [
          [-1, 0],
          [-2, 0],
          [-3, 0],
          [-4, 0],
        ]),
      ],
    },
    async (t) => {
      await hit(t, 2, 0, { mark: "strike", gone: 5, rest: 600 });
      await hit(t, 2, -3, { gone: 1 });
      await hit(t, 0, -3, { mark: "strike2", gone: 5 });
    },
  ),
  master(
    "fork",
    "기사의 심판",
    {
      piece: "knight",
      enemies: [
        ...at(2, -1, [[0, 0]]),
        ...crowd(2, -1, [
          [1, -2],
          [2, -1],
          [2, 1],
          [1, 2],
          [-1, 2],
          [-2, -1],
          [-1, -2],
        ]),
      ],
    },
    async (t) => {
      await hit(t, 2, -1, { mark: "strike", gone: 8, rest: 700 });
    },
  ),
  master(
    "crossCheck",
    "십자 심판",
    {
      piece: "bishop",
      enemies: [
        ...at(-2, 2, [[0, 0]]),
        ...crowd(
          -2,
          2,
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -2],
            [2, 0],
            [-2, 0],
            [3, 0],
            [0, -3],
          ],
          (i) => (i > 5 ? 3 : 2),
        ),
      ],
    },
    async (t) => {
      await hit(t, -2, 2, { mark: "strike", gone: 7, rest: 700 });
    },
  ),
  master(
    "slipstream",
    "무영보",
    {
      piece: "rook",
      beat: 0.3,
      enemies: at(0, 0, [
        [2, 0],
        [3, -1, "knight"],
        [3, 1, "knight"],
        [4, 0],
        [-5, 1],
        [-5, -1],
        [1, 5],
      ]),
    },
    async (t) => {
      for (let i = 1; i <= 2; i++) {
        const prey = await t.ev(
          `(() => { const S = __S; const e = S.enemies.find((e) => S.moves.some((m) => m.x === e.x && m.y === e.y)); return e && { x: e.x, y: e.y }; })()`,
        );
        if (!prey) throw new Error(`nothing in reach ${i}`);
        await hit(t, prey.x, prey.y, { mark: `kill${i}`, gone: 1 });
        const away = await t.ev(
          `(() => { const S = __S, p = S.player, far = (m) => Math.min(...S.enemies.map((e) => Math.abs(e.x - m.x) + Math.abs(e.y - m.y))); return S.moves.filter((m) => !S.enemies.some((e) => e.x === m.x && e.y === m.y)).sort((a, b) => far(b) - far(a))[0]; })()`,
        );
        await hit(t, away.x, away.y, { mark: `slip${i}`, gone: 0 });
        await check(t, `S.phase === "player"`, "no free move");
        if (i === 1) {
          const ready = await t.ev("__S.player.traitMemory.nextEscapeWave");
          while (await t.ev(`__S.wave < ${ready}`)) await retreat(t, { rest: 200, time: 300 });
        }
      }
    },
  ),
  master(
    "astralCrown",
    "궤도 폭격",
    {
      piece: "queen",
      enemies: [
        { x: -2, y: 0 },
        { x: 1, y: 0 },
        ...crowd(
          1,
          0,
          ring(3, 2)
            .filter(([, y]) => Math.abs(y) < 4)
            .slice(0, 9),
          3,
        ),
      ],
    },
    async (t) => {
      await hit(t, -2, 0, { gone: 1, rest: 260 });
      await hit(t, 1, 0, { mark: "strike", gone: 8, rest: 800 });
    },
  ),
  master(
    "echoMonarch",
    "폭풍의 칼날",
    {
      piece: "queen",
      enemies: [
        ...at(2, 0, [[0, 0]]),
        ...crowd(
          2,
          0,
          [
            [1, 0],
            [2, -1],
            [2, 1],
            [3, -2],
            [3, 2],
            [3, 0],
            [4, -3],
            [4, 3],
            [4, 1],
          ],
          (i) => (i > 6 ? 1 : 2),
        ),
      ],
    },
    async (t) => {
      await hit(t, 2, 0, { mark: "strike", gone: 8, rest: 600 });
      await sweep(t, 1);
    },
  ),
  master(
    "circuitSovereign",
    "교차 섬멸",
    {
      piece: "knight",
      enemies: [
        ...at(1, -2, [[0, 0]]),
        ...crowd(
          1,
          -2,
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [2, 1],
            [-2, 1],
            [1, 2],
            [2, -1],
          ],
          3,
        ),
      ],
    },
    async (t) => {
      await hit(t, 1, -2, { mark: "strike", gone: 8, rest: 800 });
    },
  ),

  scene(
    "evolve",
    "달인으로 진화",
    {
      piece: "queen",
      traits: { shockwave: 5, longStride: 2 },
      enemies: [
        ...at(3, 0, [
          [0, 0],
          [-1, -1],
          [0, -1, "knight"],
          [1, 0],
          [1, 1],
          [0, 1, "knight"],
        ]),
        ...at(3, -3, [[-3, 0]]),
        ...crowd(0, -3, [
          [-1, 0],
          [-1, 1],
          [0, 1],
          [1, 1],
          [-2, 1],
          [-2, 2],
        ]),
      ],
    },
    async (t) => {
      await hit(t, 3, 0, { mark: "evolve", gone: 6, rest: 2300 });
      await check(t, "p.mastered.shockwave", "it did not evolve");
      await hit(t, 0, -3, { mark: "strike", gone: 7, rest: 500 });
    },
    { setup: "p.traitXp.shockwave = 107" },
  ),

  {
    id: "late-build",
    title: "완성된 빌드",
    seed: 5,
    view: "close",
    async run(t) {
      const enemies = [];
      for (let x = -8; x <= 8; x++)
        for (let y = -4; y <= 4; y++) {
          const d = Math.max(Math.abs(x), Math.abs(y));
          if (d < 2 || (x * 7 + y * 11 + 90) % 5 > 2) continue;
          enemies.push({
            x,
            y,
            type: ["pawn", "knight", "bishop", "rook", "queen", "pawn"][(x * 3 + y * 5 + 80) % 6],
            hp: [1, 2, 3, 1, 2, 1][(x + y * 2 + 60) % 6],
          });
        }
      await open(t, {
        piece: "queen",
        level: 48,
        xp: 0,
        wave: 154,
        score: 486200,
        kills: 912,
        traits: { shockwave: 5, diagonalBurst: 5, astralCrown: 5, echoMonarch: 5, crossCheck: 5, longStride: 5 },
        mastered: ["shockwave", "diagonalBurst", "astralCrown", "echoMonarch", "crossCheck"],
        enemies,
      });
      await t.wait(700);
      const start = await t.ev("__S.enemies.length");
      const n = await sweep(t, 8, { time: 260, rest: 420 });
      if (n < 5 || (await t.ev("__S.enemies.length")) > start * 0.3) throw new Error("the sweep was too small");
      t.mark("end");
      await t.wait(1500);
      await alive(t);
    },
  },
];
