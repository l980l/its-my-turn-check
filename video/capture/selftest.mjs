// One short scene per page kind; run after changing the recorder or a module it hooks (server.mjs).
export default [
  {
    id: "self-solo",
    view: "close",
    title: "연속 처치",
    seed: 7,
    async run(t) {
      await t.stage({
        piece: "queen",
        wave: 20,
        score: 12000,
        traits: { shockwave: 3 },
        enemies: [
          { x: 2, y: 0 },
          { x: 2, y: -2 },
          { x: 3, y: 1 },
          { x: -3, y: 2, type: "knight", hp: 3 },
        ],
      });
      await t.cursor();
      await t.wait(300);
      await t.roll();
      await t.wait(500);
      await t.clickCell(2, 0);
      t.mark("kill1");
      await t.wait(500);
      await t.clickCell(2, -2);
      t.mark("kill2");
      await t.wait(1200);
      await t.still("end");
    },
  },
  {
    id: "self-phone",
    view: "portrait",
    async run(t) {
      await t.cursor();
      await t.roll();
      await t.wait(300);
      await t.click("#startButton");
      await t.wait(800);
      await t.still("end");
    },
  },
  {
    id: "self-online",
    page: "online",
    view: "half",
    async run(t, a, b) {
      // Host a room, join it with the shown code, pick pieces, then play one move each.
      await a.cursor();
      await b.cursor();
      await t.roll();
      await a.click("#hostButton");
      await a.until("/^[A-Z0-9]{6}$/.test(document.querySelector('#roomCode').textContent)");
      const code = await a.ev("document.querySelector('#roomCode').textContent");
      await b.click("#openJoinButton");
      await t.wait(300);
      await b.click("#roomInput");
      await b.type(code);
      await b.click("#joinButton");
      await a.until("!document.querySelector('#pickScreen').hidden");
      await b.until("!document.querySelector('#pickScreen').hidden");
      await t.wait(300);
      await a.click('[data-piece="queen"]');
      await b.click('[data-piece="knight"]');
      await a.click("#pickReady");
      await b.click("#pickReady");
      await a.until("document.querySelector('#pickScreen').hidden", 12000);
      await t.wait(2500);
      await t.still("end");
    },
  },
];
