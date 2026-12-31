// Staging for two-player scenes. The host's session (src/coop-page/session.js) and its engine (src/coop/runtime.js)
// own the state, so a staged board is written there and then published to the partner's view. The capture server
// keeps that session on window.__session.
const FRAMES = ["#coopFrame0", "#coopFrame1"];

// Runs in the page that holds the authority: no enemy appears that the scene did not ask for.
const stopSpawns = () => {
  for (const id of ["#coopFrame0", "#coopFrame1"]) document.querySelector(id).contentWindow.__noSpawn = true;
};
// o: p1, p2: {piece,x,y,alive,...}; traits {id: level}; mastered [id]; enemies; terrain; items; turn 0|1;
// solo: only `turn` acts this wave; turns: [{...},{...}] per-player counters; ready: {guard,castle,join} waves left.
const stagePage = (o) => {
  const w = document.querySelector("#coopFrame0").contentWindow;
  const S = w.__S;
  const api = w.CoopGame;
  const flow = window.__session.flow();
  if (o.fresh !== false)
    Object.assign(S, {
      enemies: [],
      items: [],
      terrain: [],
      emberHazards: [],
      trail: [],
      enemyTrail: [],
      effects: [],
      particles: [],
      chain: 0,
      displayChain: 0,
      coopActed: [],
      coopSpawnCarry: 0,
      kills: 0,
    });
  Object.assign(S, { phase: "player", wave: o.wave ?? 31, score: o.score ?? 18400, kills: o.kills ?? 57 });
  for (const key of ["riskBeats", "elapsedPlaySeconds"]) if (o[key] != null) S[key] = o[key];
  api.roster.forEach((p, i) => {
    Object.assign(p, { alive: true, rank: (o.level ?? 20) - 1, xp: o.xp ?? 0 }, i ? o.p2 : o.p1);
    if (o.traits) {
      p.traits = Object.keys(o.traits);
      p.traitLevels = { ...o.traits };
      p.traitXp = { ...(o.traitXp || {}) };
    }
    p.mastered = {};
    for (const id of o.mastered || []) {
      p.mastered[id] = true;
      p.traitLevels[id] ||= 5;
    }
    Object.assign(
      api.turns[i],
      {
        chain: 0,
        displayChain: 0,
        grace: 0,
        invincibleBeats: 0,
        rangeBoostMoves: 0,
        extendedMoves: 0,
        relayMoves: 0,
        relayBoost: 0,
      },
      o.turns?.[i],
    );
  });
  S.player = api.roster[api.view];
  Object.assign(S, api.turns[api.view]);
  S.enemies = (o.enemies || []).map((e) => ({
    face: { x: 0, y: 1 },
    hp: 1,
    type: "pawn",
    ...e,
    maxHp: e.maxHp || e.hp || 1,
    enemyTraits: e.traits || [],
    trait: e.traits?.[0] || null,
    splitsLeft: e.traits?.includes("split") ? 2 : 0,
  }));
  S.items = (o.items || []).map((i) => ({ life: 99, ...i }));
  S.terrain = (o.terrain || []).map((t) => ({ ...t }));
  const wait = o.ready || {};
  S.coopGuardReady = wait.guard ? S.wave + wait.guard : 0;
  S.coopCastleReady = wait.castle ? S.wave + wait.castle : 0;
  S.coopJoinReady = wait.join ? S.wave + wait.join : 0;
  S.coopReviveReady = 0;
  // Synergies set here were not earned on screen, so do not announce them.
  S.discoveredSynergies = w.TraitSystem.activeSynergies(api.roster[0].traits).map((s) => s.id);
  S.growthNotices = [];
  S.growthNoticeActive = null;
  w.document.querySelector("#growthNotice").classList.add("hidden");
  const turn = o.turn ?? 0;
  Object.assign(flow, {
    phase: "planning",
    actor: null,
    current: turn,
    eligible: [turn],
    actions: {},
    queue: turn === 0 && !o.solo ? [1] : [],
    voters: [],
    votes: {},
    hint: null,
    duration: 0,
    deadline: Date.now(),
  });
  flow.revision++;
  window.__publish();
};
const call = (fn, value) => `(${fn})(${JSON.stringify(value) ?? ""})`;
const centre = (page, i) =>
  page.ev(
    `(()=>{for(const f of ["#coopFrame0","#coopFrame1"]){const w=document.querySelector(f).contentWindow,p=w.CoopGame?.players()?.[${i}];if(p&&w.__S)w.__S.camera={x:p.x,y:p.y};w.__G?.fitBoard(true);}})()`,
  );

// One big board from the local two-player match: view 0 is P1's screen, 1 is P2's. No developer tools on screen.
export async function local(t, options) {
  const view = options.view ?? 0;
  t.view2p = view;
  // The game opens the second board on demand; load it first so the hooks below find it.
  await t.ev('document.querySelector("#coopFrame1").src="index.html?coop=1";0');
  await t.until("document.querySelector('#coopFrame1').contentWindow.CoopGame");
  await t.ev(call(stopSpawns));
  await t.ev(`(view=>{
    const s=document.createElement("style");s.textContent='#devTools,#devRestartEnd{display:none!important}.board-views iframe:nth-child('+(view+1)+'){display:block!important}.board-views iframe:nth-child('+(2-view)+'){display:block!important;position:fixed;left:-3000px;width:100vw;height:100vh}';
    document.head.append(s);
    // The second board repeats the first one's match. Keep its sounds apart so nothing plays twice.
    const w=document.querySelector("#coopFrame1").contentWindow;w.__clock=Object.create(window.__clock,{sounds:{value:[]}});
    document.querySelector("#devButton").click();
    // Shown as in a real match: one board over the whole window.
    document.querySelector("#coopApp").dataset.dev="false";document.querySelector("#boardViews").classList.remove("split");
    for(const f of ["#coopFrame0","#coopFrame1"]){const w=document.querySelector(f).contentWindow;w.dispatchEvent(new w.Event("resize"));}
  })(${view})`);
  await t.until("window.__session?.flow()?.phase==='planning'");
  await t.ev(
    `document.querySelector("#devAutoBoth").click();${view ? 'document.querySelector("#devPlayer").click()' : ""}`,
  );
  await t.ev(call(stagePage, options));
  await centre(t, options.look ?? options.turn ?? 0);
  await t.cursor();
  await t.wait(700);
}
// Two real screens joined over the local channel, through the room and piece picker, before recording.
export async function online(t, a, b, options, { pieces = [options.p1.piece, options.p2.piece] } = {}) {
  await a.ev(call(stopSpawns));
  await a.cursor();
  await b.cursor();
  await enter(t, a, b, pieces);
  await a.ev(call(stagePage, options));
  await t.wait(200);
  for (const page of [a, b]) await centre(page, options.look ?? options.turn ?? 0);
  await t.wait(900);
  await same(a, b);
}
export async function join(t, a, b) {
  await a.click("#hostButton", { time: 30 });
  await a.until("/^[A-Z0-9]{6}$/.test(document.querySelector('#roomCode').textContent)");
  const code = await a.ev("document.querySelector('#roomCode').textContent");
  await b.click("#openJoinButton", { time: 30 });
  await b.click("#roomInput", { time: 30 });
  await b.type(code, 20);
  await b.click("#joinButton", { time: 30 });
  await a.until(
    "!document.querySelector('#pickReady').parentElement.closest('[hidden]')&&document.querySelectorAll('#pickPlayers li').length===2",
  );
  await b.until("!document.querySelector('#pickScreen').hidden");
  await t.wait(500);
}
export async function enter(t, a, b, pieces) {
  await join(t, a, b);
  await a.click(`[data-piece="${pieces[0]}"]`, { time: 60 });
  await b.click(`[data-piece="${pieces[1]}"]`, { time: 60 });
  await a.click("#pickReady", { time: 60 });
  await b.click("#pickReady", { time: 60 });
  await a.until("document.querySelector('#pickScreen').hidden", 12000);
  await b.until("document.querySelector('#pickScreen').hidden", 12000);
}
export const restage = (page, options) => page.ev(call(stagePage, options));

const state =
  "(f=>{const w=document.querySelector(f).contentWindow,S=w.__S,A=w.CoopGame;return JSON.stringify({wave:S.wave,score:S.score,phase:S.phase,players:A.players().map(p=>[p.x,p.y,p.piece,p.alive,p.xp,p.rank,p.traits]),enemies:S.enemies.map(e=>[e.x,e.y,e.type,e.hp])})})";
// Both screens must show one match: compare turn, score, players and enemies.
export async function same(a, b) {
  const [one, two] = b
    ? [await a.ev(`${state}("#coopFrame0")`), await b.ev(`${state}("#coopFrame0")`)]
    : [await a.ev(`${state}("#coopFrame0")`), await a.ev(`${state}("#coopFrame1")`)];
  if (one !== two) throw new Error(`the two screens differ:\n${one}\n${two}`);
}
// End of a local scene: same state on both boards, and the expected number of enemies left.
export async function finish(t, left) {
  await same(t);
  const n = await t.ev('document.querySelector("#coopFrame0").contentWindow.__S.enemies.length');
  if (left != null && n !== left)
    throw new Error(`expected ${left} enemies left, got ${n}: ${await t.ev(`${state}("#coopFrame0")`)}`);
  const extra = await t.ev('document.querySelector("#coopFrame1").contentWindow.__clock.sounds.length');
  if (extra) console.log(`     (${extra} sounds of the hidden board left out)`);
}
const planning = (slot) => `window.__session.flow().phase==="planning"&&window.__session.flow().current===${slot}`;
// One move of a player. The shown player clicks; the other one's move goes through their own board.
export async function go(t, slot, x, y, { mark, pause = 40, time = 380 } = {}) {
  await t.until(planning(slot));
  await t.wait(slot === t.view2p ? pause : pause + 240);
  if (slot === t.view2p) await t.clickCell(x, y, { frame: FRAMES[slot], time });
  else
    await t.ev(
      `document.querySelector("${FRAMES[slot]}").contentWindow.CoopGame.request({type:"move",move:{x:${x},y:${y}}})`,
    );
  await t.until(`(f=>f.phase!=="planning"||f.current!==${slot})(window.__session.flow())`, 1500);
  await t.until(
    `(p=>p.x===${x}&&p.y===${y})(document.querySelector("#coopFrame0").contentWindow.CoopGame.players()[${slot}])`,
    1500,
  );
  if (mark) t.mark(mark);
}
// Online: a page clicks its own move.
export async function play(t, page, slot, x, y, { mark, pause = 60, time = 420 } = {}) {
  await page.until(`(d=>d.querySelector("#coopFrame0").contentWindow.CoopGame.interactive)(document)`, 6000);
  await t.wait(pause);
  await page.clickCell(x, y, { frame: FRAMES[0], time });
  await page.until(
    `(p=>p.x===${x}&&p.y===${y})(document.querySelector("#coopFrame0").contentWindow.CoopGame.players()[${slot}])`,
    2500,
  );
  if (mark) t.mark(mark);
}
export const nextTurn = (t, slot = 0) => t.until(planning(slot), 4000);
export const at = (type, hp, ...cells) => cells.map(([x, y]) => ({ x, y, type, hp }));
export const pawns = (...cells) => at("pawn", 1, ...cells);
// The move the game's own AUTO would make, for natural-looking turns.
export const best = (page, slot) =>
  page.ev(`document.querySelector("#coopFrame0").contentWindow.CoopGame.auto(${slot})`);
