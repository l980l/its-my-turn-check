import { myTurn, safeCell } from "./lib.mjs";
// Far pawns keep the board alive without reaching the player during the scene.
const FAR = [
  { x: -7, y: -4 },
  { x: 7, y: -5, type: "knight" },
  { x: -7, y: 4, type: "bishop" },
  { x: 6, y: 5 },
];

// Shows the reach, strikes along `path` (each cell holds an enemy), then waits on the result.
const intro = (piece, title, path, enemies) => ({
  id: `piece-${piece}`,
  title,
  view: "close",
  seed: 5,
  async run(t) {
    await t.stage({ piece, level: 20, wave: 16, score: 8200, enemies: [...enemies, ...FAR] });
    await t.cursor();
    await t.wait(600);
    await t.roll();
    t.mark("reach");
    await t.wait(1000);
    for (const [x, y] of path) {
      const kills = await t.ev("__S.kills");
      await t.clickCell(x, y, { time: 480 });
      t.mark((await t.ev("__S.kills")) > kills ? "kill" : "move");
      await t.wait(420);
    }
    await t.wait(1100);
  },
});

export default [
  intro(
    "queen",
    "퀸",
    [
      [3, -3],
      [3, 0],
      [0, 0],
    ],
    [
      { x: 3, y: -3 },
      { x: 3, y: 0, type: "knight" },
      { x: 0, y: 0 },
    ],
  ),
  intro(
    "rook",
    "룩",
    [
      [0, -3],
      [3, -3],
      [3, 0],
    ],
    [
      { x: 0, y: -3 },
      { x: 3, y: -3, type: "bishop" },
      { x: 3, y: 0 },
    ],
  ),
  intro(
    "bishop",
    "비숍",
    [
      [2, -2],
      [4, 0],
      [4, -1],
    ],
    [
      { x: 2, y: -2 },
      { x: 4, y: 0, type: "knight" },
      { x: 4, y: -1 },
    ],
  ),
  intro(
    "knight",
    "나이트",
    [
      [1, -2],
      [3, -1],
      [2, 1],
    ],
    [
      { x: 1, y: -2 },
      { x: 3, y: -1, type: "rook" },
      { x: 2, y: 1 },
    ],
  ),
  intro(
    "king",
    "킹",
    [
      [1, -1],
      [2, -1],
      [2, 0],
    ],
    [
      { x: 1, y: -1 },
      { x: 2, y: -1, type: "knight" },
      { x: 2, y: 0 },
    ],
  ),
  {
    id: "turn-cycle",
    title: "적이 움직이고, 내가 움직인다",
    view: "close",
    seed: 3,
    async run(t) {
      const board = {
        piece: "queen",
        level: 20,
        wave: 9,
        score: 3100,
        beat: 0.9,
        phase: "enemy",
        enemies: [
          { x: -7, y: -4 },
          { x: 7, y: -4, type: "knight" },
          { x: 10, y: 4, type: "bishop" },
          { x: -11, y: 3, type: "rook" },
          { x: 1, y: -7 },
        ],
      };
      // Staged twice: the first time lets the menu fade out, the second starts the enemy turn afresh.
      await t.stage(board);
      await t.cursor();
      await t.wait(700);
      await t.stage(board);
      await t.roll();
      t.mark("enemy turn");
      for (const goal of [
        [-1, 3],
        [2, 0],
        [-2, -1],
      ]) {
        await myTurn(t);
        t.mark("my turn");
        await t.wait(450);
        const cell = await safeCell(t, goal);
        if (!cell) throw new Error("no safe cell");
        await t.clickCell(...cell, { time: 460 });
        t.mark("move");
      }
      await myTurn(t);
      await t.wait(1100);
    },
  },
  {
    id: "chain",
    title: "처치하면 한 번 더",
    view: "close",
    seed: 7,
    async run(t) {
      const path = [
        [2, -2],
        [2, 1],
        [-1, 1],
        [-3, -1],
        [-1, -3],
        [1, -1],
        [3, 1],
        [3, -2],
      ];
      const types = ["pawn", "knight", "pawn", "bishop", "pawn", "rook", "pawn", "queen"];
      await t.stage({
        piece: "queen",
        level: 20,
        wave: 24,
        score: 15400,
        enemies: [
          ...path.map(([x, y], i) => ({ x, y, type: types[i] })),
          { x: -6, y: 4 },
          { x: 7, y: 4, type: "knight" },
        ],
      });
      await t.cursor();
      await t.wait(600);
      await t.roll();
      await t.wait(700);
      for (const [i, [x, y]] of path.entries()) {
        await t.clickCell(x, y, { time: Math.max(250, 400 - i * 22) });
        t.mark(`chain ${await t.ev("__S.chain")}`);
        await t.wait(Math.max(150, 280 - i * 20));
      }
      await t.wait(1500);
    },
  },
  {
    id: "levelup",
    title: "레벨업과 특성 선택",
    view: "close",
    seed: 12,
    async run(t) {
      await t.stage({
        piece: "queen",
        level: 3,
        xp: 5,
        wave: 11,
        score: 3900,
        traits: { shockwave: 1 },
        enemies: [{ x: 2, y: -2 }, { x: 2, y: 1, type: "knight" }, { x: -1, y: 1 }, ...FAR],
      });
      await t.cursor();
      await t.wait(600);
      await t.roll();
      await t.wait(600);
      await t.clickCell(2, -2);
      t.mark("kill");
      await t.wait(450);
      await t.clickCell(2, 1);
      t.mark("levelup");
      await t.wait(900);
      for (const i of [0, 1, 2]) {
        await t.move(`.upgrade-choice[data-choice="${i}"]`, 380);
        await t.wait(520);
      }
      await t.click('.upgrade-info[data-choice="1"]', { time: 380 });
      t.mark("detail");
      await t.wait(1500);
      await t.click('.upgrade-choice[data-choice="1"]', { time: 380 });
      t.mark("pick");
      await t.wait(900);
      await t.clickCell(-1, 1);
      t.mark("kill");
      await t.wait(1400);
    },
  },
];
