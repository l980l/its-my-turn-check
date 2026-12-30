import { at, compare, hit, retreat, check } from "./lib.mjs";

const LOOP = [
  [2, 0],
  [2, -2],
  [0, -2],
  [-2, -2],
  [-2, 0],
  [-2, 2],
  [0, 2],
  [2, 2],
  [4, 0],
];

export default [
  compare("trait-shockwave", "충격파", {
    options: {
      piece: "rook",
      enemies: at(3, 0, [
        [0, 0],
        [-1, -1],
        [0, -1, "knight"],
        [1, -1],
        [1, 0, "bishop"],
        [1, 1],
        [0, 1, "knight"],
        [-1, 1],
      ]),
    },
    act: (t, level) => hit(t, 3, 0, { mark: `strike${level}`, gone: 1 + level }),
  }),
  compare("trait-diagonalBurst", "대각 파동", {
    options: {
      piece: "bishop",
      enemies: at(2, -2, [
        [0, 0],
        [1, -1, "bishop"],
        [1, 1, "bishop"],
        [-2, -2],
        [2, 2],
        [2, -2],
      ]),
    },
    // Resting on an enemy for two seconds opens its tooltip, so the cursor leaves.
    async act(t, level) {
      await hit(t, 2, -2, { mark: `strike${level}`, gone: level === 1 ? 2 : 5 });
      await t.move({ x: 790, y: 590 }, 300);
    },
  }),
  compare("trait-longStride", "큰 걸음", {
    options: {
      piece: "rook",
      enemies: [
        ...at(0, 0, [
          [4, 0],
          [8, 0, "rook"],
          [8, -4, "knight"],
          [-5, 2],
          [1, 3],
        ]),
      ],
    },
    async act(t, level) {
      if (level === 1) return hit(t, 4, 0, { mark: "strike1", gone: 1, time: 600 });
      await hit(t, 8, 0, { mark: "strike5", gone: 1, time: 700 });
      await hit(t, 8, -4, { gone: 1 });
    },
  }),
  compare("trait-royalStep", "왕의 걸음", {
    options: {
      piece: "king",
      enemies: at(0, 0, [
        [2, 0],
        [6, 0, "rook"],
        [3, -3, "knight"],
        [-4, 1],
        [-3, -2],
      ]),
    },
    async act(t, level) {
      if (level === 1) return hit(t, 2, 0, { mark: "strike1", gone: 1, time: 600 });
      await hit(t, 6, 0, { mark: "strike5", gone: 1, time: 700 });
      await hit(t, 3, -3, { gone: 1 });
    },
  }),
  compare("trait-magnet", "자력 충격", {
    options: {
      piece: "queen",
      enemies: at(-3, 0, [
        [0, 0],
        [-1, -1, "rook", 4],
        [-1, 0, "queen", 4],
        [-1, 1, "knight", 2],
        [0, -1, "knight", 2],
        [1, -1, "pawn", 1],
        [1, 1, "pawn", 1],
        [0, 1, "pawn", 1],
      ]),
    },
    act: (t, level) => hit(t, -3, 0, { mark: `strike${level}`, gone: level === 1 ? 2 : 4 }),
  }),
  compare("trait-chainSpark", "연쇄의 깨달음", {
    options: {
      piece: "queen",
      level: 12,
      xp: 0,
      enemies: LOOP.map(([x, y], i) => ({ x, y, type: i % 3 ? "pawn" : "knight" })),
    },
    hold: 900,
    async act(t, level) {
      const every = level === 1 ? 8 : 3;
      for (const [i, [x, y]] of LOOP.entries())
        await hit(t, x, y, {
          gone: 1,
          time: 230,
          rest: 130,
          mark: (i + 1) % every ? undefined : `spark${level}-${i + 1}`,
        });
      await check(t, `p.xp === ${level === 1 ? 10 : 12}`, "chainSpark XP");
    },
  }),
  compare("trait-echoBlade", "잔향검", {
    options: {
      piece: "rook",
      enemies: at(-2, 0, [
        [0, 0],
        [-2, 0, "knight"],
        [-3, 0],
        [-4, 0, "bishop"],
        [-2, -2, "rook", 2],
        [-3, 2, "rook", 2],
      ]),
    },
    act: (t, level) => hit(t, -2, 0, { mark: `strike${level}`, gone: level === 1 ? 2 : 4 }),
  }),
  compare("trait-fork", "기사의 일격", {
    options: {
      piece: "knight",
      enemies: at(2, -1, [
        [0, 0],
        [1, -2],
        [2, -1, "bishop"],
        [2, 1],
        [1, 2, "knight"],
        [-1, 2],
        [-2, -1],
      ]),
    },
    act: (t, level) => hit(t, 2, -1, { mark: `strike${level}`, gone: 1 + level }),
  }),
  compare("trait-crossCheck", "십자 타격", {
    options: {
      piece: "bishop",
      enemies: at(-2, 2, [
        [0, 0],
        [1, 0, "rook"],
        [-1, 0],
        [0, -2, "knight"],
        [0, 1],
        [-2, 0, "bishop"],
      ]),
    },
    act: (t, level) => hit(t, -2, 2, { mark: `strike${level}`, gone: level === 1 ? 2 : 5 }),
  }),
  // Lv. 5 uses the escape again after four turns; Lv. 1 would still be waiting.
  compare("trait-slipstream", "바람걸음", {
    options: {
      piece: "rook",
      beat: 0.3,
      enemies: at(0, 0, [
        [2, 0],
        [3, -1, "knight"],
        [3, 1, "knight"],
        [4, 0],
        [-6, 1],
        [-6, -1],
        [-1, 5],
      ]),
    },
    async act(t, level) {
      await hit(t, 2, 0, { mark: `kill${level}`, gone: 1 });
      await hit(t, -1, 0, { mark: `slip${level}`, gone: 0 });
      await check(t, `S.phase === "player"`, "slipstream did not keep the turn");
      if (level === 1) return;
      const ready = await t.ev("__S.player.traitMemory.nextEscapeWave");
      while (await t.ev(`__S.wave < ${ready}`)) await retreat(t, { rest: 60, time: 240 });
      const prey = await t.ev(
        `(() => { const S = __S; const e = S.enemies.find((e) => S.moves.some((m) => m.x === e.x && m.y === e.y)); return e && { x: e.x, y: e.y }; })()`,
      );
      if (!prey) throw new Error("nothing to take on the second escape");
      await hit(t, prey.x, prey.y, { mark: "kill5b", gone: 1 });
      const away = await t.ev(
        `(() => { const S = __S, G = __G; const m = S.moves.filter((m) => !S.enemies.some((e) => e.x === m.x && e.y === m.y)).sort((a, b) => Math.abs(b.x - S.player.x) + Math.abs(b.y - S.player.y) - Math.abs(a.x - S.player.x) - Math.abs(a.y - S.player.y))[0]; return m; })()`,
      );
      await hit(t, away.x, away.y, { mark: "slip5b", gone: 0 });
      await check(t, `S.phase === "player"`, "second slip failed");
    },
  }),
  compare("trait-astralCrown", "고리 타격", {
    options: {
      piece: "queen",
      enemies: [
        ...at(0, 0, [
          [-2, 0],
          [0, -2],
        ]),
        ...at(3, -2, [
          [0, 0],
          [-2, -2],
          [0, -2, "knight"],
          [2, -2],
          [2, 0, "bishop"],
          [2, 2],
          [0, 2, "knight"],
          [-2, 2],
        ]),
      ],
    },
    async act(t, level) {
      await hit(t, -2, 0, { gone: 1, rest: 220 });
      await hit(t, 0, -2, { gone: 1, rest: 260 });
      await hit(t, 3, -2, { mark: `strike${level}`, gone: 1 + level });
    },
  }),
  compare("trait-echoMonarch", "부채날", {
    options: {
      piece: "queen",
      enemies: at(2, 0, [
        [0, 0],
        [1, 0],
        [2, -2, "bishop"],
        [2, 2, "bishop"],
        [3, 0, "knight"],
        [3, -3],
        [3, 3],
        [-1, -2, "rook", 2],
      ]),
    },
    act: (t, level) => hit(t, 2, 0, { mark: `strike${level}`, gone: 1 + level }),
  }),
  compare("trait-circuitSovereign", "교차 타격", {
    options: {
      piece: "knight",
      enemies: [
        { x: -1, y: -2 },
        ...at(1, -1, [
          [0, 0],
          [1, 0, "rook"],
          [0, 1, "rook"],
          [2, -1],
          [2, 1],
          [1, 2, "knight"],
          [-1, 2],
        ]),
      ],
    },
    async act(t, level) {
      await hit(t, -1, -2, { gone: 1, rest: 260 });
      await hit(t, 1, -1, { mark: `strike${level}`, gone: 1 + level });
    },
  }),
];
