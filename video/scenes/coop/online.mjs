// Two joined screens: rooms, turns, suggestions, votes, chat, revival, a lost connection and the result.
import { at, best, join, online, pawns, play, same } from "./lib.mjs";
const scene = (id, title, seed, run) => ({ id, title, seed, page: "online", view: "half", run });
const F = "#coopFrame0";
const game = `document.querySelector("${F}").contentWindow`;
const TRAITS = { tether: 2, rally: 1, guard: 1 };
const calm = (n) => `(f=>f.phase==="planning"&&f.current===${n})(window.__session.flow())`;
// English says the same in more letters, so it is typed faster and both languages take the same time.
const say = async (t, page, ko, en) => {
  const text = t.T(ko, en);
  if (await page.ev("document.querySelector('#roomPanel').hidden")) {
    await page.click("#menuButton", { time: 260 });
    await t.wait(120);
  }
  await page.click("#chatInput", { time: 260 });
  await page.type(text, (55 * ko.length) / text.length);
  await t.wait(120);
  await page.click("#chatForm button", { time: 260 });
  t.mark("chat");
  await t.wait(260);
};
const choice = (i) => `.upgrade-choice[data-choice="${i}"]`;
export default [
  scene("coop-lobby", "방 만들기와 초대 코드", 61, async (t, a, b) => {
    await a.cursor();
    await b.cursor();
    await t.wait(300);
    await t.roll();
    await t.wait(700);
    await a.click("#hostButton", { time: 500 });
    await a.until(
      "/^[A-Z0-9]{6}$/.test(document.querySelector('#roomCode').textContent)&&!document.querySelector('#pickScreen').hidden",
    );
    t.mark("room");
    await t.wait(900);
    const code = await a.ev("document.querySelector('#roomCode').textContent");
    // The partner's line changes once somebody has joined.
    const partner = "document.querySelector('#pickPlayers li:nth-child(2)').textContent";
    const empty = await a.ev(partner);
    await b.click("#openJoinButton", { time: 500 });
    await t.wait(300);
    await b.click("#roomInput", { time: 300 });
    await b.type(code, 130);
    await t.wait(250);
    await b.click("#joinButton", { time: 350 });
    await b.until("!document.querySelector('#pickScreen').hidden");
    await a.until(`${partner} !== ${JSON.stringify(empty)}`);
    t.mark("joined");
    await t.wait(1600);
  }),
  scene("coop-pick", "기물 고르고 준비", 62, async (t, a, b) => {
    await a.cursor();
    await b.cursor();
    await join(t, a, b);
    await t.roll();
    await t.wait(700);
    await a.click('[data-piece="queen"]', { time: 350 });
    await b.click('[data-piece="rook"]', { time: 350 });
    await t.wait(300);
    await b.click('[data-piece="knight"]', { time: 350 });
    await t.wait(400);
    await a.click("#pickReady", { time: 450 });
    t.mark("ready");
    await t.wait(500);
    await b.click("#pickReady", { time: 450 });
    t.mark("ready");
    await b.until("document.querySelector('#pickScreen').hidden", 5000);
    t.mark("start");
    await t.wait(2200);
    await same(a, b);
  }),
  scene("coop-play", "한 보드, 두 사람", 63, async (t, a, b) => {
    await online(t, a, b, {
      p1: { piece: "queen", x: -2, y: 0 },
      p2: { piece: "knight", x: 2, y: 0 },
      traits: TRAITS,
      wave: 25,
      enemies: [...pawns([-3, -3], [1, -2], [3, 2], [-1, 3], [4, -3], [-5, 1]), ...at("knight", 1, [0, -4], [5, 1])],
    });
    await t.roll();
    await t.wait(500);
    const pages = [a, b];
    let turns = 0;
    let last = -1;
    while (turns < 9) {
      await a.until(`(f=>f.phase==="planning")(window.__session.flow())`, 5000);
      const slot = await a.ev("window.__session.flow().current");
      const page = pages[slot];
      if (slot !== last) {
        t.mark(`P${slot + 1}`);
        last = slot;
      }
      await page.until(`${game}.CoopGame.interactive`, 3000);
      const move = await best(a, slot);
      await play(t, page, slot, move.x, move.y, { time: 330, pause: 80 });
      turns++;
    }
    await t.wait(600);
    await same(a, b);
    await t.wait(700);
  }),
  scene("coop-hint", "동료에게 이동 추천", 64, async (t, a, b) => {
    await online(t, a, b, {
      p1: { piece: "queen", x: -2, y: 0 },
      p2: { piece: "rook", x: 1, y: 1 },
      traits: TRAITS,
      enemies: [...pawns([1, -3], [4, 1], [-6, 3]), ...at("rook", 1, [1, -1])],
    });
    await t.roll();
    await t.wait(600);
    await b.clickCell(1, -3, { frame: F, time: 550 });
    t.mark("hint");
    await t.wait(1100);
    await play(t, a, 0, 1, -3, { mark: "kill" });
    await play(t, a, 0, 0, -3);
    await a.until(calm(1), 4000);
    await t.wait(300);
    await a.clickCell(4, 1, { frame: F, time: 550 });
    t.mark("hint");
    await t.wait(1100);
    await play(t, b, 1, 4, 1, { mark: "kill" });
    await t.wait(500);
    await same(a, b);
    await t.wait(800);
  }),
  scene("coop-reward", "보상 카드 추천", 65, async (t, a, b) => {
    await online(t, a, b, {
      p1: { piece: "queen", x: -1, y: 1 },
      p2: { piece: "knight", x: 2, y: 1 },
      level: 4,
      xp: 17,
      traits: { tether: 1, rally: 1 },
      enemies: pawns([-1, -1], [3, -2], [-4, -2]),
    });
    await t.roll();
    await t.wait(600);
    await play(t, a, 0, -1, -1);
    await b.until(
      `${game}.__S.phase==="upgrade"&&!${game}.document.querySelector("#upgradeScreen,.upgrade").closest(".hidden")`,
      3000,
    );
    t.mark("levelup");
    await t.wait(1300);
    await b.click(choice(1), { frame: F, time: 550 });
    t.mark("recommend");
    await t.wait(1300);
    await a.click(choice(1), { frame: F, time: 550 });
    t.mark("pick");
    await t.wait(1900);
    await same(a, b);
    await t.wait(500);
  }),
  scene("coop-vote", "위험한 계약 투표", 66, async (t, a, b) => {
    await online(t, a, b, {
      p1: { piece: "queen", x: -1, y: 1 },
      p2: { piece: "rook", x: 2, y: 1 },
      wave: 39,
      traits: TRAITS,
      enemies: pawns([-1, -4], [5, -3], [-5, 3]),
    });
    await t.roll();
    await t.wait(400);
    await play(t, a, 0, -1, 0);
    await play(t, b, 1, 2, 0);
    await a.until(`window.__session.flow().phase==="risk"`, 3000);
    t.mark("vote");
    await t.wait(1300);
    await a.click("#riskAccept", { frame: F, time: 500 });
    t.mark("P1");
    await t.wait(1100);
    await b.click("#riskAccept", { frame: F, time: 500 });
    t.mark("accepted");
    await t.wait(1800);
    await same(a, b);
    if (!(await a.ev(`${game}.__S.riskBeats`))) throw new Error("the contract was not accepted");
  }),
  scene("coop-chat", "채팅", 67, async (t, a, b) => {
    await online(t, a, b, {
      p1: { piece: "queen", x: -2, y: 0 },
      p2: { piece: "knight", x: 2, y: 1 },
      traits: TRAITS,
      enemies: [...pawns([-2, -3], [3, -1], [5, 2]), ...at("rook", 1, [-5, 2])],
    });
    await t.roll();
    await t.wait(400);
    await say(t, a, "왼쪽 룩은 내가 막을게", "I’ll take the rook on the left");
    await say(t, b, "좋아, 난 오른쪽!", "OK, I’ll go right!");
    await say(t, a, "연결선 켜질 만큼만 붙자", "Stay close enough for Tether");
    await say(t, b, "4칸 안이지? 알겠어 ㅎㅎ", "Within 4 tiles, right? Got it");
    await play(t, a, 0, -2, -3, { mark: "kill" });
    await say(t, b, "나이스!!", "Nice!!");
    await t.wait(1100);
    await same(a, b);
  }),
  scene("coop-revive", "동료 부활", 68, async (t, a, b) => {
    await online(t, a, b, {
      p1: { piece: "queen", x: -2, y: 1 },
      p2: { piece: "king", x: 2, y: 0 },
      level: 4,
      xp: 17,
      traits: { tether: 1, rally: 1 },
      enemies: [...at("queen", 1, [5, 1]), ...pawns([-6, -3], [-6, 3])],
    });
    await t.roll();
    await t.wait(500);
    await play(t, a, 0, -1, 1);
    await play(t, b, 1, 2, 1);
    await b.until(`document.querySelector("#deathDialog").open`, 4000);
    t.mark("death");
    await t.wait(1500);
    await b.click("#deathSpectate", { time: 450 });
    await t.wait(200);
    await play(t, a, 0, 2, 1, { mark: "kill" });
    await a.until(`${game}.__S.phase==="upgrade"`, 3000);
    t.mark("levelup");
    await t.wait(1400);
    await a.click(choice(0), { frame: F, time: 550 });
    await b.until(`${game}.CoopGame.players()[1].alive`, 3000);
    t.mark("revive");
    await t.wait(1900);
    await same(a, b);
  }),
  // After the drop the guest also carries on alone, so only P1's screen tells this story.
  scene("coop-disconnect", "연결이 끊겨도 AUTO가 대신", 69, async (t, a, b) => {
    await online(t, a, b, {
      p1: { piece: "queen", x: -2, y: 0 },
      p2: { piece: "rook", x: 2, y: 0 },
      traits: TRAITS,
      enemies: [...pawns([2, -3], [-2, -3], [5, 2], [-5, 3], [6, -3]), ...at("knight", 1, [5, 0])],
    });
    await t.roll();
    await t.wait(900);
    await b.ev("window.__offline=true");
    t.mark("offline");
    await a.until(`document.querySelector("#netStatus").dataset.state==="quiet"`, 4000);
    t.mark("quiet");
    await a.until(`document.querySelector("#netStatus").dataset.state==="lost"`, 6000);
    t.mark("lost");
    await t.wait(500);
    await play(t, a, 0, -2, -3, { mark: "kill" });
    await play(t, a, 0, -1, -2);
    await a.until(calm(1), 3000);
    t.mark("auto");
    const from = await a.ev(`${game}.CoopGame.players()[1].directKills`);
    await a.until(calm(0), 9000);
    await t.wait(500);
    if (!((await a.ev(`${game}.CoopGame.players()[1].directKills`)) > from)) throw new Error("AUTO took nothing");
    await t.wait(900);
  }),
  scene("coop-result", "2인 결과와 되감기", 70, async (t, a, b) => {
    await online(t, a, b, {
      p1: { piece: "queen", x: -2, y: 0 },
      p2: { piece: "king", x: 1, y: 0 },
      traits: { tether: 2, rally: 1 },
      wave: 63,
      score: 84250,
      kills: 171,
      enemies: pawns([-2, -3], [2, -1], [-5, -3], [5, 3]),
    });
    // A few unrecorded turns give the replay something to rewind.
    await play(t, a, 0, -2, -3);
    await play(t, a, 0, -2, -1);
    await play(t, b, 1, 2, -1);
    await play(t, b, 1, 2, 0);
    await a.until(calm(0), 4000);
    await play(t, a, 0, -2, 0);
    await play(t, b, 1, 1, 0);
    await a.until(calm(0), 4000);
    await a.ev(
      `(w=>{const S=w.__S;S.enemies=[[-5,1,"queen"],[4,1,"rook"],[-6,-3,"pawn"],[7,-2,"pawn"]].map(([x,y,type])=>({x,y,type,face:{x:0,y:1},hp:1,maxHp:1,enemyTraits:[],trait:null,splitsLeft:0}));S.phase="player";window.__publish()})(${game})`,
    );
    await t.wait(700);
    await same(a, b);
    await t.roll();
    await t.wait(700);
    await play(t, a, 0, -2, 1);
    await play(t, b, 1, 1, 1);
    for (const page of [a, b])
      await page.until(`document.querySelector("#coopApp").dataset.screen==="endScreen"`, 5000);
    t.mark("checkmate");
    await t.wait(1900);
    const shown = `Boolean(document.querySelector("#replayFrame").contentWindow?.CoopGame?.replaying)`;
    for (const [page, id] of [
      [a, "#endReview0"],
      [b, "#endReview1"],
    ]) {
      await page.click(id, { time: 450 });
      // The replay page loads over the real network, so hold the recording until it is there.
      for (let i = 0; i < 200 && !(await page.ev(shown)); i++) await new Promise((r) => setTimeout(r, 50));
    }
    t.mark("replay");
    await t.wait(700);
    for (let i = 0; i < 4; i++) {
      await a.click("#replayPrev", { time: i ? 60 : 350 });
      await b.click("#replayPrev", { time: i ? 60 : 350 });
      await t.wait(330);
    }
    for (let i = 0; i < 4; i++) {
      await a.click("#replayNext", { time: i ? 60 : 300 });
      await b.click("#replayNext", { time: i ? 60 : 300 });
      await t.wait(330);
    }
    await t.wait(1100);
  }),
];
