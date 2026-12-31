import { myTurn, safeCell } from "./lib.mjs";
const seen = (t) => t.ev(`localStorage.setItem("its-my-turn-tutorial-seen", "1")`);
// Ends a real little game: a few safe turns, then one step into an enemy's reach.
const doomed = {
  piece: "queen",
  level: 20,
  wave: 43,
  score: 508200,
  enemies: [
    { x: -5, y: -3 },
    { x: 5, y: -3, type: "knight" },
    { x: 6, y: 3, type: "bishop" },
    { x: -6, y: 2, type: "rook" },
    { x: 0, y: -6, type: "queen" },
    { x: 2, y: 6, type: "knight" },
    { x: 7, y: -1 },
    { x: -3, y: 6 },
  ],
};
const fatalCell = (t) =>
  t.ev(
    `(() => { const m = __S.moves.filter((m) => !__S.enemies.some((e) => e.x === m.x && e.y === m.y) && __G.projectedEnemyCapture(m)).sort((a, b) => Math.hypot(a.x - __S.player.x, a.y - __S.player.y) - Math.hypot(b.x - __S.player.x, b.y - __S.player.y))[0]; return m && [m.x, m.y]; })()`,
  );
async function lastTurns(t, turns) {
  for (let i = 0; i < turns; i++) {
    await myTurn(t);
    const cell = await safeCell(
      t,
      [
        [-1, 2],
        [2, 0],
        [0, -1],
        [-2, 1],
      ][i % 4],
    );
    if (!cell) break;
    await t.ev(`__G.playerMove(__S.moves.find((m) => m.x === ${cell[0]} && m.y === ${cell[1]}))`);
  }
  await myTurn(t);
  await t.wait(700);
}
async function stepIn(t) {
  const cell = await fatalCell(t);
  if (!cell) throw new Error("nothing can catch the player");
  await t.clickCell(...cell, { time: 520 });
}

// Moves a slider together with the cursor.
async function slide(t, id, to) {
  await t.ev(`document.querySelector("${id}").scrollIntoView({ block: "nearest" })`);
  const spot = (v) =>
    t.ev(
      `(() => { const r = document.querySelector("${id}").getBoundingClientRect(); return { x: r.left + 8 + (r.width - 16) * ${v} / 100, y: r.top + r.height / 2 }; })()`,
    );
  let v = Number(await t.ev(`document.querySelector("${id}").value`));
  await t.move(await spot(v), 420);
  for (const n = 16, from = v, i = { v: 1 }; i.v <= n; i.v++) {
    v = Math.round(from + ((to - from) * i.v) / n);
    await t.ev(
      `(() => { const e = document.querySelector("${id}"); e.value = ${v}; e.dispatchEvent(new Event("input", { bubbles: true })); })()`,
    );
    await t.move(await spot(v), 34);
  }
}

export default [
  {
    id: "menu",
    title: "메인 화면",
    view: "pc",
    async run(t) {
      await t.cursor();
      await t.wait(500);
      await t.roll();
      await t.wait(700);
      for (const id of ["startButton", "coopButton", "rankingButton", "traitCodexButton", "tutorialButton"]) {
        await t.move(`#${id}`, 420);
        await t.wait(330);
      }
      await t.move("#startButton", 520);
      await t.wait(1000);
    },
  },
  {
    id: "piece-select",
    title: "시작 기물 선택",
    view: "pc",
    async run(t) {
      await seen(t);
      await t.cursor();
      await t.wait(400);
      await t.roll();
      await t.wait(500);
      await t.click("#startButton");
      t.mark("open");
      await t.wait(800);
      for (const p of ["queen", "rook", "bishop", "knight", "king"]) {
        await t.move(`[data-piece="${p}"].piece-choice`, 360);
        await t.wait(480);
      }
      await t.click('[data-piece="knight"].piece-choice', { time: 420 });
      t.mark("pick");
      await t.wait(2200);
    },
  },
  {
    id: "checkmate",
    title: "체크메이트",
    view: "close",
    seed: 4,
    async run(t) {
      await t.stage(doomed);
      await t.cursor();
      await lastTurns(t, 2);
      await t.roll();
      await t.wait(900);
      await stepIn(t);
      t.mark("move");
      await t.until("__S.phase === 'captured'");
      t.mark("captured");
      await t.until("__S.phase === 'dead'");
      t.mark("shatter");
      await t.until("__S.phase === 'rewind'");
      t.mark("rewind");
      await t.wait(1300);
    },
  },
  {
    id: "rewind",
    title: "마지막 5수 되감기",
    view: "close",
    seed: 4,
    async run(t) {
      await t.stage(doomed);
      await t.cursor();
      await lastTurns(t, 3);
      await stepIn(t);
      await t.until("__S.phase === 'rewind'");
      await t.wait(400);
      await t.roll();
      await t.wait(900);
      for (let i = 0; i < 4; i++) {
        await t.click("#rewindPrev", { time: i ? 60 : 420 });
        t.mark("back");
        await t.wait(620);
      }
      await t.wait(300);
      for (let i = 0; i < 4; i++) {
        await t.click("#rewindNext", { time: i ? 60 : 420 });
        t.mark("forward");
        await t.wait(720);
      }
      await t.wait(1000);
    },
  },
  {
    id: "result",
    title: "결과 화면",
    view: "close",
    seed: 4,
    async run(t) {
      await t.stage({ ...doomed, wave: 82 });
      await t.ev("__G.startVerifiedRun()");
      await t.ev("__S.kills = 143");
      await t.cursor();
      await lastTurns(t, 3);
      await stepIn(t);
      await t.until("__S.phase === 'rewind'");
      await t.wait(400);
      await t.roll();
      await t.wait(600);
      await t.click("#rewindDone");
      t.mark("result");
      await t.until("!document.querySelector('#scoreSubmit').classList.contains('hidden')");
      t.mark("rank");
      await t.wait(1300);
      await t.click("#scoreName");
      await t.type(t.T("체크메이트장인", "MateInOne"), 100);
      await t.wait(200);
      await t.click("#scoreMessage", { time: 300 });
      await t.type(t.T("다음엔 백 턴 간다!", "100 turns next time!"), t.T(85, 50));
      await t.wait(400);
      await t.click("#submitScoreButton");
      t.mark("submit");
      await t.wait(2000);
    },
  },
  {
    id: "ranking",
    title: "랭킹",
    view: "pc",
    async run(t) {
      await t.cursor();
      await t.wait(400);
      await t.roll();
      await t.wait(400);
      await t.click("#rankingButton");
      t.mark("open");
      await t.wait(1500);
      await t.click("#rankingNext");
      t.mark("page 2");
      await t.wait(900);
      for (const tab of ["queen", "rook", "bishop", "knight", "king"]) {
        await t.click(`#rankingTabs [data-category="${tab}"]`, { time: 340 });
        t.mark(tab);
        await t.wait(620);
      }
      await t.click('#rankingTabs [data-category="coop"]');
      t.mark("coop");
      await t.wait(2300);
    },
  },
  {
    id: "codex",
    title: "특성 도감",
    view: "pc",
    async run(t) {
      const scroll = async (to, time) => {
        const from = await t.ev("document.querySelector('#traitCodexList').scrollTop");
        const n = Math.round((time * t.fps) / 1000);
        for (let i = 1; i <= n; i++) {
          const k = i / n;
          const e = k * k * (3 - 2 * k);
          await t.ev(`document.querySelector('#traitCodexList').scrollTop = ${from + (to - from) * e}`);
          await t.frame();
        }
      };
      await t.cursor();
      await t.wait(400);
      await t.roll();
      await t.wait(400);
      await t.click("#traitCodexButton");
      t.mark("open");
      await t.wait(1000);
      const end = await t.ev(
        "(() => { const e = document.querySelector('#traitCodexList'); return e.scrollHeight - e.clientHeight; })()",
      );
      await t.move("#traitCodexList", 350);
      t.mark("scroll");
      await scroll(end, 2600);
      await t.wait(500);
      await scroll(0, 1100);
      for (const n of [2, 3, 4, 5]) {
        await t.click(`#traitLevelFilter [data-level="${n}"]`, { time: 300 });
        t.mark(`level ${n}`);
        await t.wait(850);
      }
      await t.wait(900);
    },
  },
  {
    id: "howto",
    title: "HOW TO PLAY",
    view: "pc",
    async run(t) {
      await t.cursor();
      await t.wait(400);
      await t.roll();
      await t.wait(400);
      await t.click("#tutorialButton");
      t.mark("page 1");
      await t.wait(1500);
      const pages = Number((await t.ev("document.querySelector('#tutorialStep').textContent")).match(/\d+/g).at(-1));
      for (let page = 2; page <= pages; page++) {
        await t.click("#tutorialNext", { time: page === 2 ? 420 : 60 });
        t.mark(`page ${page}`);
        await t.wait(1450);
      }
      await t.wait(600);
    },
  },
  {
    id: "settings",
    title: "게임 설정",
    view: "pc",
    seed: 6,
    async run(t) {
      const flip = async (id, name) => {
        await t.click(id, { time: 380 });
        t.mark(name);
      };
      await t.stage({
        piece: "queen",
        level: 20,
        wave: 26,
        score: 18800,
        traits: { shockwave: 3, magnet: 2, echoBlade: 2 },
        enemies: [
          { x: -5, y: -3 },
          { x: 5, y: -3, type: "knight" },
          { x: 6, y: 3, type: "bishop" },
          { x: -6, y: 2, type: "rook" },
          { x: 24, y: -2, type: "queen" },
          { x: -24, y: 3, type: "knight" },
          { x: 2, y: 15 },
          { x: -23, y: -5, type: "king" },
        ],
        phase: "enemy",
      });
      await t.cursor();
      await myTurn(t);
      await t.wait(300);
      await t.roll();
      await t.wait(600);
      await t.click("#soundToggle");
      t.mark("open");
      await t.wait(500);
      await t.move("#bgmSelect", 320);
      for (const v of ["rush", "boss"]) {
        await t.ev(
          `(() => { const e = document.querySelector("#bgmSelect"); e.value = "${v}"; e.dispatchEvent(new Event("change", { bubbles: true })); })()`,
        );
        t.mark(`song ${v}`);
        await t.wait(750);
      }
      await slide(t, "#bgmVolumeRange", 40);
      t.mark("bgm");
      await t.wait(250);
      await slide(t, "#sfxVolumeRange", 70);
      t.mark("sfx");
      await t.wait(350);
      await flip("#offscreenIndicatorToggle", "offscreen off");
      await t.wait(600);
      await flip("#offscreenIndicatorToggle", "offscreen on");
      await t.wait(400);
      await flip("#enemyTrailToggle", "paths off");
      await t.wait(600);
      await flip("#enemyTrailToggle", "paths on");
      await t.wait(400);
      await t.move("#uiScaleSelect", 380);
      for (const v of ["1", "1.25", "1.5", "auto"]) {
        await t.ev(
          `(() => { const e = document.querySelector("#uiScaleSelect"); e.value = "${v}"; e.dispatchEvent(new Event("change", { bubbles: true })); })()`,
        );
        t.mark(`size ${v}`);
        await t.move("#uiScaleSelect", 120);
        await t.wait(650);
      }
      await t.wait(500);
    },
  },
  {
    id: "tooltip",
    title: "마우스로 적 정보 보기",
    view: "close",
    seed: 6,
    async run(t) {
      await t.stage({
        piece: "queen",
        level: 20,
        wave: 61,
        score: 98200,
        traits: { shockwave: 3, magnet: 2 },
        enemies: [
          { x: -4, y: -1, type: "knight", hp: 3, traits: ["guardian"] },
          { x: -5, y: 0, type: "rook", hp: 2 },
          { x: 5, y: 2, type: "bishop", hp: 2 },
        ],
        items: [{ x: 2, y: 1, type: "aegis", life: 8 }],
        terrain: [
          { x: -2, y: 1, type: "wormhole", pair: 1 },
          { x: 6, y: -1, type: "wormhole", pair: 1 },
          { x: 1, y: 2, type: "amplifier" },
        ],
        boss: { kind: "rook", x: 3, y: -2, bossAxis: "row" },
      });
      await t.cursor();
      await t.wait(1300);
      await t.roll();
      await t.wait(300);
      // The game shows a tip after the mouse rests for two seconds.
      for (const [name, x, y] of [
        ["enemy", -5, 0],
        ["boss", 3, -2],
        ["item", 2, 1],
        ["terrain", -2, 1],
      ]) {
        await t.move({ cell: [x, y] }, 420);
        await t.until("!document.querySelector('#enemyTraitTip').classList.contains('hidden')", 4000);
        t.mark(name);
        await t.wait(name === "boss" ? 2300 : 1500);
      }
      await t.wait(300);
    },
  },
];
