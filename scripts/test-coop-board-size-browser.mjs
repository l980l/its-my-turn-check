// Run against a local server (npm run serve:test) and headless Chrome on CDP port 9225.
// A co-op match gives the board exactly the room a solo run gives it: same canvas, same beat meter, same cell size.
// The shell adds only a corner button on each side (the right one where solo has its ⚙), and neither covers a legal move.
// Two joined pages over a local channel; the test imports S, pos, size and moves.
import assert from "node:assert/strict";
import { exposeModules } from "./expose-modules.mjs";

const EXPOSE = exposeModules("__hud", {
  S: "core/state.js#state",
  pos: "core/viewport.js#cellToScreen",
  size: "core/viewport.js#cellSize",
  view: "core/viewport.js#view",
  moves: "rules/movement.js#refreshMoves",
});
import { writeFileSync } from "node:fs";
const base = process.argv[2] || "http://localhost:8000";
const shots = process.argv[3];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tabs = [];
const CHANNEL = `window.supabase={createClient(){return{channel(name){const bus=new BroadcastChannel(name),on=[];bus.onmessage=e=>{for(const [event,fn] of on)if(event===e.data.event)fn({payload:e.data.payload})};return{on(_,f,fn){on.push([f.event,fn]);return this},subscribe(fn){setTimeout(()=>fn('SUBSCRIBED'),20);return this},send(m){bus.postMessage(m);return Promise.resolve('ok')},unsubscribe(){bus.close()}}}}}};localStorage.setItem('its-my-turn-tutorial-seen','1')`;
async function page(url, ready) {
  const browser = await (await fetch("http://127.0.0.1:9225/json/version")).json();
  const control = new WebSocket(browser.webSocketDebuggerUrl);
  await new Promise((r) => (control.onopen = r));
  const { targetId } = await new Promise((resolve) => {
    control.onmessage = (e) => resolve(JSON.parse(e.data).result);
    control.send(
      JSON.stringify({ id: 1, method: "Target.createTarget", params: { url: "about:blank", newWindow: true } }),
    );
  });
  control.close();
  tabs.push(targetId);
  const target = (await (await fetch("http://127.0.0.1:9225/json/list")).json()).find((p) => p.id === targetId);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  const errors = [];
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const key = ++id;
      pending.set(key, { resolve, reject });
      ws.send(JSON.stringify({ id: key, method, params }));
    });
  ws.onmessage = async (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      m.error ? p.reject(m.error) : p.resolve(m.result);
    }
    if (m.method === "Runtime.exceptionThrown")
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  };
  const ev = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Network.enable");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Network.setBlockedURLs", { urls: ["*supabase.co*", "*cdn.jsdelivr.net*"] });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: EXPOSE });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: CHANNEL });
  await send("Page.navigate", { url: base + url });
  const until = async (x, what) => {
    for (let n = 0; n < 400; n++) {
      if (await ev(`Boolean(${x})`).catch(() => false)) return;
      await wait(50);
    }
    const seen = await ev(
      "JSON.stringify([document.readyState,document.visibilityState,[...document.querySelectorAll('iframe')].map(f=>[f.src,f.contentDocument?.readyState,Boolean(f.contentWindow?.CoopGame),Boolean(f.contentWindow?.__hud)]),performance.getEntriesByType('resource').length])",
    ).catch(String);
    throw new Error(`timed out: ${what} ${seen} ${errors.join(" | ")}`);
  };
  await until(ready, `${url} loads`);
  return { ev, send, errors, until };
}
const G = "document.querySelector('#coopFrame0').contentWindow";
// A queen far from everyone else on her turn: 24 moves, three rows up and down.
const queen = (w) =>
  `(()=>{const {S,moves}=${w}.__hud;S.camera={x:50,y:50};S.enemies=[];S.items=[];S.terrain=[];S.traits=[];S.phase='player';S.elapsed=0;S.player.piece='queen';S.player.x=S.player.y=50;moves();})()`;
const measure = (
  w,
) => `(()=>{const w=${w},d=w.document,{S,pos,size}=w.__hud,box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(v=>+v.toFixed(1))},canvas=d.querySelector('#game'),b=canvas.getBoundingClientRect(),
  hit=(x,y)=>{const e=document.elementFromPoint(x,y);if(w===window)return e===canvas?null:e?.id||e?.className||e?.tagName;return e?.id!=='coopFrame0'?e?.id||e?.className||e?.tagName:d.elementFromPoint(x,y)===canvas?null:'in the frame'};
  return {board:box(canvas),meter:box(d.querySelector('.meter')),cell:+size().toFixed(2),moves:S.moves.length,corner:box(w===window?document.querySelector('#soundToggle'):document.querySelector('#menuButton')),
    covered:S.moves.flatMap(m=>{const q=pos(m.x,m.y),s=size()/2-3;return [[0,0],[-s,-s],[s,-s],[-s,s],[s,s]].map(([dx,dy])=>[b.left+q.x+dx,b.top+q.y+dy]).filter(([x,y])=>x>b.left&&x<b.right&&y>b.top&&y<b.bottom).map(([x,y])=>hit(x,y)).filter(Boolean).map(n=>m.x+','+m.y+' under '+n)})}})()`;
try {
  const [solo, a, b] = await Promise.all([
    page("/index.html", "window.__hud"),
    page("/coop.html", `${G}?.CoopGame && ${G}.__hud`),
    page("/coop.html", `${G}?.CoopGame && ${G}.__hud`),
  ]);
  await solo.ev("document.querySelector('#startButton').click()");
  await wait(200);
  await solo.ev("document.querySelector('.piece-choice[data-piece=queen]').click()");
  await a.ev("document.querySelector('#hostButton').click()");
  await a.until("/^[A-Z2-9]{6}$/.test(document.querySelector('#roomCode').textContent)", "a room code");
  const code = await a.ev("document.querySelector('#roomCode').textContent");
  await b.ev(
    `document.querySelector('#roomInput').value='${code}';document.querySelector('#joinForm').requestSubmit()`,
  );
  await a.until("document.querySelectorAll('#pickPlayers li').length===2", "both players");
  assert.ok(
    await a.ev(
      "(()=>{const e=document.querySelector('#pickLeave'),r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e})()",
    ),
    "the piece picker has its own way out of the room",
  );
  for (const [p, piece] of [
    [a, "queen"],
    [b, "rook"],
  ]) {
    await p.ev(`document.querySelector('.pick-choice[data-piece="${piece}"]').click()`);
    await p.until("!document.querySelector('#pickReady').disabled", "the piece is chosen");
    await p.ev("document.querySelector('#pickReady').click()");
  }
  await a.until("document.querySelector('#pickScreen').hidden", "the run starts");
  await a.until(`${G}.CoopGame.interactive`, "the host's turn");
  for (const [name, width, height, mobile] of [
    ["desktop", 1440, 900, false],
    ["full HD", 1920, 1080, false],
    ["phone 390", 390, 844, true],
    ["phone 320", 320, 568, true],
    ["landscape phone", 844, 390, true],
    ["small landscape phone", 667, 375, true],
  ]) {
    for (const p of [solo, a])
      await p.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    await wait(250);
    // A slow computer may not have fitted the board to the new size yet.
    for (const [p, w] of [
      [solo, "window"],
      [a, G],
    ])
      await p.until(
        `innerWidth===${width}&&(w=>{const {view}=w.__hud,r=w.document.querySelector('#game').getBoundingClientRect();return w.innerWidth===${width}&&r.width===view.width&&r.height===view.height&&view.portraitPhone===w.matchMedia("(max-width:560px)").matches})(${w})`,
        `${name}: the board fits the new size`,
      );
    await solo.ev(queen("window"));
    await a.ev(queen(G));
    await wait(80);
    // Both read in the same state, before the next beat or snapshot changes it.
    const [one, two] = await Promise.all([
      solo.ev(`${queen("window")};${measure("window")}`),
      a.ev(`${queen(G)};${measure(G)}`),
    ]);
    assert.equal(two.moves, 24, `${name}: the queen has 24 moves`);
    assert.deepEqual(two.board, one.board, `${name}: the co-op board is as large as the solo board`);
    assert.deepEqual(two.meter, one.meter, `${name}: the beat meter is in the same place`);
    assert.equal(two.cell, one.cell, `${name}: cells are the same size`);
    assert.deepEqual(two.corner, one.corner, `${name}: the menu button sits where solo has its ⚙`);
    assert.deepEqual(two.covered, [], `${name}: no legal move is under a co-op control`);
    const text = await a.ev(
      `[...document.querySelectorAll('#actionHint,#cameraButton')].map(e=>({px:parseFloat(getComputedStyle(e).fontSize),wide:e.scrollWidth>e.clientWidth+1}))`,
    );
    for (const t of text)
      assert.ok(t.px >= 12 && !t.wide, `${name}: the turn line and the button are readable ${JSON.stringify(t)}`);
    if (shots) {
      await a.ev(
        "document.querySelector('#chatInput').value='왼쪽 룩은 내가 막을게';document.querySelector('#chatForm').requestSubmit()",
      );
      await wait(120);
      writeFileSync(
        `${shots}/${width}.png`,
        Buffer.from((await a.send("Page.captureScreenshot", { format: "png" })).data, "base64"),
      );
    }
    await a.ev("document.querySelector('#menuButton').click()");
    const panel = await a.ev(
      "[...document.querySelectorAll('#roomPanel button,#roomPanel input,#roomCode')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {id:e.id||e.textContent,ok:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}})",
    );
    assert.ok(
      panel.some((e) => e.id === "leaveButton") && panel.every((e) => e.ok),
      `${name}: everything in the room panel can be reached ${JSON.stringify(panel)}`,
    );
    if (shots)
      writeFileSync(
        `${shots}/${width}-panel.png`,
        Buffer.from((await a.send("Page.captureScreenshot", { format: "png" })).data, "base64"),
      );
    await a.ev("document.querySelector('#menuButton').click()");
  }
  await a.ev("document.querySelector('#menuButton').click();document.querySelector('#coopFrame0').focus()");
  await wait(80);
  assert.equal(
    await a.ev("document.querySelector('#roomPanel').hidden"),
    true,
    "touching the board closes the room panel",
  );
  // Queen ×1 and rook ×1.5: the team plays for the mean, on both screens.
  for (const p of [a, b])
    assert.equal(
      await p.ev(`${G}.document.querySelector('#scoreMultiplier').textContent`),
      "×1.25",
      "the team multiplier shows next to the score",
    );
  for (const p of [solo, a, b]) assert.deepEqual(p.errors, [], "no page errors");
  console.log(
    "PASS co-op board size: canvas, beat meter, cells and corner button match solo at 6 sizes; no move covered; room panel reachable; closes on the board; team multiplier shown.",
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
await Promise.all(tabs.map((id) => fetch(`http://127.0.0.1:9225/json/close/${id}`).catch(() => {})));
process.exit();
