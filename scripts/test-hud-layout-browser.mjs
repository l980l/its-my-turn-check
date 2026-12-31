// Run against a local server (npm run serve:test) and headless Chrome on CDP port 9225.
// The board starts below the HUD band: no legal move sits under a HUD control (a landscape
// queen used to open a trait panel instead of moving), trait slots are 44px touch targets,
// and the beat meter stays clear of the ⚙ button. On landscape phones the board also ends
// above the beat meter and the cells shrink just enough for all of a queen's moves to be whole
// on it (they used to be cut by the HUD and the screen edge, or sit under the meter).
// the test imports S, pos, size and moves; nothing is written back.
import assert from "node:assert/strict";
import { COUNT_DRAWS, exposeModules } from "./expose-modules.mjs";

const EXPOSE = exposeModules(
  "__hud",
  {
    S: "core/state.js#state",
    pos: "core/viewport.js#cellToScreen",
    size: "core/viewport.js#cellSize",
    moves: "rules/movement.js#refreshMoves",
  },
  `window.__hud.draws = 0; window.__hud.media = 0; ${COUNT_DRAWS("window.__hud.draws")}
  { const real = window.matchMedia.bind(window); window.matchMedia = (query) => { window.__hud.media++; return real(query); }; }`,
);
const base = process.argv[2] || "http://localhost:8000";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Every tab this run opened, closed at the end even when a check fails.
const tabs = [];
const closeTabs = () => Promise.all(tabs.map((id) => fetch(`http://127.0.0.1:9225/json/close/${id}`).catch(() => {})));

async function page(width, height, mobile) {
  const browser = await (await fetch("http://127.0.0.1:9225/json/version")).json();
  const control = new WebSocket(browser.webSocketDebuggerUrl);
  await new Promise((r) => (control.onopen = r));
  const created = await new Promise((resolve) => {
    control.onmessage = (e) => resolve(JSON.parse(e.data).result);
    control.send(
      JSON.stringify({ id: 1, method: "Target.createTarget", params: { url: "about:blank", newWindow: true } }),
    );
  });
  control.close();
  tabs.push(created.targetId);
  const target = (await (await fetch("http://127.0.0.1:9225/json/list")).json()).find((p) => p.id === created.targetId);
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
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Network.setBlockedURLs", { urls: ["*supabase.co*", "*cdn.jsdelivr.net*"] });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: EXPOSE });
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: "localStorage.setItem('its-my-turn-tutorial-seen','1')",
  });
  await send("Page.navigate", { url: `${base}/index.html` });
  for (let n = 0; n < 100 && !(await ev("Boolean(window.__hud)")); n++) await wait(50);
  assert.ok(await ev("Boolean(window.__hud)"), "the test reached the game's modules");
  return { ev, errors, close: () => Promise.race([send("Page.close").catch(() => {}), wait(500)]) }; // the socket can drop before Page.close answers
}

// Resolves once the page has drawn a few more frames, however long those take.
const FRAMES = "(async()=>{for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r))})()";
const sizes = [
  ["desktop", 1440, 900, false],
  ["phone 390", 390, 844, true],
  ["phone 320", 320, 568, true],
  ["landscape phone", 844, 390, true],
  ["landscape phone with browser bars", 844, 330, true],
  ["small landscape phone", 667, 375, true],
];
const cellSizes = [];
try {
  for (const [name, width, height, mobile] of sizes) {
    const p = await page(width, height, mobile);
    await p.ev("document.querySelector('#startButton').click()");
    await wait(200);
    await p.ev("document.querySelector('.piece-choice[data-piece=queen]').click()");
    await wait(300);
    // A queen alone at the origin on her turn: 24 moves, up to three rows above her.
    await p.ev(
      "(()=>{const {S,moves}=window.__hud;S.player.x=S.player.y=0;S.camera={x:0,y:0};S.enemies=[];S.items=[];S.terrain=[];S.phase='player';S.elapsed=0;moves();})()",
    );
    await wait(150);
    const r =
      await p.ev(`(()=>{const {S,pos,size}=window.__hud,canvas=document.querySelector('#game'),board=canvas.getBoundingClientRect(),
      box=e=>e.getBoundingClientRect(),bar=box(document.querySelector('.xp-track')),meter=box(document.querySelector('.meter')),gear=box(document.querySelector('#soundToggle')),
      slots=[...document.querySelectorAll('.held-trait-slot')].map(box),s=size(),
      cells=S.moves.map(m=>{const q=pos(m.x,m.y);return {left:board.left+q.x-s/2,right:board.left+q.x+s/2,top:board.top+q.y-s/2,bottom:board.top+q.y+s/2};});
      const covered=S.moves.map(m=>{const q=pos(m.x,m.y),x=board.left+q.x,y=board.top+q.y;
        if(y<board.top||y>board.bottom||x<board.left||x>board.right)return null; // drawn as an edge arrow instead
        const hit=document.elementFromPoint(x,y);return hit===canvas?null:m.x+","+m.y+" under "+(hit?.id||hit?.className||hit?.tagName);}).filter(Boolean);
      const overlap=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
      return {moves:S.moves.length,covered,boardTop:board.top,barBottom:bar.bottom,cell:+s.toFixed(1),boardBottom:board.bottom,meterTop:meter.top,
        cut:cells.filter(c=>c.top<board.top-0.5||c.bottom>board.bottom+0.5||c.left<board.left-0.5||c.right>board.right+0.5).length,
        onMeter:cells.filter(c=>overlap(c,meter)).length,fill:(Math.max(...cells.map(c=>c.bottom))-Math.min(...cells.map(c=>c.top)))/board.height,smallestSlot:Math.min(...slots.map(b=>Math.min(b.width,b.height))),
        meterOnGear:overlap(meter,gear),overflowX:document.documentElement.scrollWidth>innerWidth,playerOffCentre:Math.abs(pos(S.player.x,S.player.y).y-board.height/2)}})()`);
    // A resting board is drawn about 30 times a second, a covered one less, and a resized one at once (resizing clears it).
    const rate =
      await p.ev(`(async()=>{const h=window.__hud,frame=()=>new Promise(r=>requestAnimationFrame(r)),second=async()=>{const from=performance.now();let n=0,t=0;while(n<10||t<1000){await frame();n++;t=performance.now()-from;}return {frames:n,seconds:t/1000};};
      for(let i=0;i<3;i++)await frame();h.S.flash=0;h.S.particles=[];h.S.effects=[];await second();
      h.draws=h.media=0;const rest=await second();rest.draws=h.draws;const media=h.media;
      let late=0;for(let i=0;i<8;i++){await frame();const before=h.draws;dispatchEvent(new Event("resize"));await frame();if(h.draws===before)late++;}
      h.S.phase="risk";await frame();h.draws=0;const covered=await second();covered.draws=h.draws;h.S.phase="player";return {rest,media,late,covered}})()`);
    // Counted over a second and at least 10 frames, because a slow computer shows only a few each second.
    const saves = ({ frames, seconds, draws }, most) => draws >= Math.min(3, frames / 5) && draws / seconds <= most;
    assert.ok(saves(rate.rest, 36), `${name}: a resting board saves frames ${JSON.stringify(rate.rest)}`);
    assert.ok(saves(rate.covered, 20), `${name}: a board behind a window saves more ${JSON.stringify(rate.covered)}`);
    // A board with no size (a hidden frame) must not end the frame loop.
    const revived =
      await p.ev(`(async()=>{const h=window.__hud,c=document.querySelector('#game'),wait=t=>new Promise(r=>setTimeout(r,t));
      c.style.display="none";dispatchEvent(new Event("resize"));await wait(300);const empty=c.width;
      c.style.display="";dispatchEvent(new Event("resize"));await wait(100);h.draws=0;for(let i=0;i<100&&!h.draws;i++)await wait(50);return {empty,draws:h.draws}})()`);
    assert.equal(revived.empty, 0, `${name}: the hidden board has no size`);
    assert.ok(revived.draws > 0, `${name}: the board goes on after it was hidden`);
    assert.equal(rate.late, 0, `${name}: a resized board is redrawn in the next frame`);
    assert.ok(rate.media < 5, `${name}: drawing does not ask for the screen width again and again (${rate.media}/s)`);
    assert.equal(r.moves, 24, `${name}: the queen has 24 moves`);
    assert.ok(r.boardTop >= r.barBottom, `${name}: the board starts below the XP bar (${r.boardTop} < ${r.barBottom})`);
    assert.deepEqual(r.covered, [], `${name}: no legal move is under a HUD control`);
    assert.equal(r.cut, 0, `${name}: every queen move is whole on the board (${r.cut} cut, ${r.cell}px cells)`);
    assert.equal(r.onMeter, 0, `${name}: no queen move is under the beat meter`);
    if (height < 520) {
      assert.ok(
        r.boardBottom <= r.meterTop,
        `${name}: the board ends above the beat meter (${r.boardBottom} > ${r.meterTop})`,
      );
      assert.ok(
        r.fill >= 0.9,
        `${name}: the seven rows fill the board, so cells shrink only as far as needed (${r.fill.toFixed(2)}, ${r.cell}px)`,
      );
    } else
      assert.ok(r.boardBottom >= height - 0.5, `${name}: elsewhere the board still runs to the bottom of the screen`);
    cellSizes.push(`${name} ${r.cell}px`);
    assert.ok(r.smallestSlot >= 44, `${name}: trait slots are at least 44px (${r.smallestSlot})`);
    assert.equal(r.meterOnGear, false, `${name}: the beat meter clears the ⚙ button`);
    assert.equal(r.overflowX, false, `${name}: no horizontal scroll`);
    assert.ok(r.playerOffCentre < 1, `${name}: the player is centred on the board`);
    if (name === "desktop") {
      // Anything that grows the HUD (wrapping chips, fonts, the UI size) moves the board down with it.
      await p.ev("document.querySelector('.xp-progress').style.paddingTop='40px'");
      await wait(200);
      await p.ev(FRAMES);
      const [top, bar] = await p.ev(
        "[document.querySelector('#game').getBoundingClientRect().top, document.querySelector('.xp-track').getBoundingClientRect().bottom]",
      );
      assert.ok(top >= bar && top - bar < 12, `${name}: a taller HUD pushes the board down (${top} vs ${bar})`);
      await p.ev("document.querySelector('.xp-progress').style.paddingTop=''");
      await wait(200);
      await p.ev(FRAMES);
      // A status chip resizes the board after that frame was drawn, and resizing a canvas clears it.
      // This observer runs right after the game's own, so it sees the pixels the browser is about to paint.
      const frames =
        await p.ev(`(async()=>{const {S}=window.__hud,canvas=document.querySelector('#game'),ctx=canvas.getContext('2d'),seen=[],
        rest=async()=>{await new Promise(r=>setTimeout(r,200));for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r));};let height=canvas.height;
        const watch=new ResizeObserver(()=>{if(canvas.height===height)return;height=canvas.height;
          seen.push(ctx.getImageData(0,0,canvas.width,canvas.height).data.some(v=>v>0));});
        watch.observe(document.querySelector(".hud"));S.grace=S.riskBeats=0;await rest();seen.length=0;
        S.riskBeats=5;await rest();S.riskBeats=0;await rest();watch.disconnect();return seen})()`);
      assert.deepEqual(
        frames,
        [true, true],
        `${name}: the board is never painted blank when a status chip appears or goes`,
      );
    }
    if (name === "phone 390") {
      // Long Stride plus range boosts: a 7-row reach shrinks cells only as far as the board below the HUD needs.
      const fit =
        await p.ev(`(()=>{const {S,pos,size}=window.__hud,board=document.querySelector('#game').getBoundingClientRect();
        S.moves=[];for(const y of [-7,7])for(const x of [-3,0,3])S.moves.push({x,y});S.moveReach={x:3,y:7};
        const s=size(),rows=S.moves.map(m=>pos(m.x,m.y).y);return {cell:s,top:Math.min(...rows)-s/2,bottom:Math.max(...rows)+s/2,height:board.height}})()`);
      assert.ok(fit.top >= 0 && fit.bottom <= fit.height, `${name}: a 7-row reach stays on the board`);
      assert.ok(fit.cell >= 39, `${name}: a 7-row reach keeps cells at least 39px (${fit.cell})`);
    }
    assert.deepEqual(p.errors, [], `${name}: no page errors`);
    await p.close();
  }
  console.log(
    `PASS HUD layout: board below the HUD band (and above the beat meter on landscape phones), every queen move whole on the board and clear of HUD controls, 44px trait slots, long reaches fit, meter clear of ⚙, no blank board when chips change · ${cellSizes.join(" · ")}`,
  );
} catch (error) {
  console.error(error);
  await closeTabs();
  process.exit(1);
}
process.exit(0);
