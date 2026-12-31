// Run against a local server (npm run serve:test) and headless Chrome on CDP port 9225.
// After a real capture and the replay, the result screen leads with the score: it is the
// largest text, and the rank line is muted when the lookup fails (ranking is blocked here),
// with a retry button that runs the lookup again. Without the record form the panel fits with no scrolling. With it, the panel stays on
// screen and scrolls, so every field and button can be reached (11-23 UI review P2: at
// 844×390 and 320×568 the buttons used to sit off screen with no way to scroll).
// the test imports S, beginRun and enemyBeat; nothing is written back.
import assert from "node:assert/strict";
import { exposeModules } from "./expose-modules.mjs";

const EXPOSE = exposeModules("__death", { S: "core/state.js#state", enemyBeat: "rules/turns.js#runEnemyTurn" });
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
  // A queen start scores ×1; other tests leave their own start piece in this browser profile.
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source:
      "localStorage.setItem('its-my-turn-tutorial-seen','1');localStorage.setItem('its-my-turn-start-piece','queen')",
  });
  await send("Page.navigate", { url: `${base}/index.html` });
  for (let n = 0; n < 100 && !(await ev("Boolean(window.__death)")); n++) await wait(50);
  assert.ok(await ev("Boolean(window.__death)"), "the test reached the game's modules");
  return { ev, errors, close: () => Promise.race([send("Page.close").catch(() => {}), wait(500)]) }; // the socket can drop before Page.close answers
}

// Visible text in the panel, the panel box, and every control: on screen and on top once scrolled to.
const measure = `(()=>{const z=parseFloat(getComputedStyle(document.querySelector('#app')).getPropertyValue('--ui-scale'))||1;
  const panel=document.querySelector('#gameOverScreen .panel'),r=panel.getBoundingClientRect();
  const texts=[...panel.querySelectorAll('*')].filter(e=>e.getClientRects().length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))
    .map(e=>({id:e.id||e.tagName,text:e.textContent.trim().slice(0,30),px:+(parseFloat(getComputedStyle(e).fontSize)*z).toFixed(1)}));
  const controls=[...panel.querySelectorAll('input,textarea,button')].filter(e=>e.getClientRects().length).map(e=>{e.scrollIntoView({block:'nearest'});const b=e.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    return {id:e.id,top:Math.round(b.top),bottom:Math.round(b.bottom),onTop:e.contains(hit)};});
  panel.scrollTop=0;
  return {vh:innerHeight,top:r.top,bottom:r.bottom,scroll:panel.scrollHeight-panel.clientHeight,texts,controls,
    score:document.querySelector('#resultScore').textContent,line:document.querySelector('#resultText').textContent,
    rankColor:getComputedStyle(document.querySelector('#resultRank')).color,pageOverflow:document.scrollingElement.scrollWidth-innerWidth};})()`;
const GOLD = "rgb(255, 209, 102)";
const sizes = {
  desktop: [1440, 900, false],
  phone390: [390, 844, true],
  phone320: [320, 568, true],
  landscape: [844, 390, true],
  landscapeBars: [844, 330, true],
};
const report = [];
try {
  for (const [name, [width, height, mobile]] of Object.entries(sizes)) {
    const p = await page(width, height, mobile);
    // A knight two squares off takes the player on the next enemy beat; the replay follows.
    await p.ev(`(()=>{const {S,enemyBeat}=window.__death;document.querySelector("#startButton").click();document.querySelector(".piece-choice[data-piece=queen]").click();S.grace=0;S.wave=22;S.score=1234;S.kills=9;
      S.player.x=0;S.player.y=0;S.enemies=[{x:1,y:-2,type:"knight",face:{x:0,y:1},hp:1,maxHp:1}];S.phase="enemy";enemyBeat();})()`);
    // Game time moves with the frames, so this takes longer on a slow computer.
    for (let n = 0; n < 600 && (await p.ev("window.__death.S.phase")) !== "rewind"; n++) await wait(50);
    assert.equal(await p.ev("window.__death.S.phase"), "rewind", `${name}: the capture opens the replay`);
    await p.ev("document.querySelector('#rewindDone').click()");
    await wait(400);
    await p.ev("document.fonts.ready");

    const m = await p.ev(measure);
    assert.equal(m.score, "1,234점", `${name}: the score is the headline`);
    assert.equal(m.line, "23턴 · 9개 처치 · 나이트에게 잡힘", `${name}: result line`);
    const score = m.texts.find((t) => t.id === "resultScore");
    for (const t of m.texts) {
      assert.ok(t.px >= 12, `${name}: ${t.text} is ${t.px}px`);
      if (t !== score)
        assert.ok(score.px >= t.px * 1.75, `${name}: the score (${score.px}px) outranks "${t.text}" (${t.px}px)`);
    }
    assert.notEqual(m.rankColor, GOLD, `${name}: a failed rank lookup is muted, not gold`);
    assert.ok(
      m.controls.some((c) => c.id === "rankRetry"),
      `${name}: a failed lookup shows the retry button`,
    );
    assert.ok(m.top >= 0 && m.bottom <= m.vh, `${name}: result panel on screen (${m.top}–${m.bottom} of ${m.vh})`);
    assert.ok(m.scroll <= 1, `${name}: without the record form the panel fits (scrolls by ${m.scroll}px)`);
    for (const c of m.controls)
      assert.ok(c.top >= 0 && c.bottom <= m.vh && c.onTop, `${name}: ${c.id} on screen: ${JSON.stringify(c)}`);
    assert.ok(m.pageOverflow <= 0, `${name}: no sideways scroll`);

    // The retry asks the board again; it is still blocked, so the button comes back.
    await p.ev(
      `(()=>{window.__lookups=0;const f=window.fetch;window.fetch=(...a)=>(String(a[0]).includes('/rest/v1/leaderboard')&&window.__lookups++,f(...a));document.querySelector('#rankRetry').click();})()`,
    );
    for (let n = 0; n < 40 && (await p.ev("document.querySelector('#rankRetry').classList.contains('hidden')")); n++)
      await wait(50);
    assert.equal(
      await p.ev("window.__lookups"),
      3,
      `${name}: the retry asks for the top ten, the cutoff and the rank again`,
    );
    assert.equal(
      await p.ev("document.querySelector('#rankRetry').classList.contains('hidden')"),
      false,
      `${name}: still offline, the retry comes back`,
    );

    // The tallest case: a TOP 10 score shows the name and message fields (and no retry: the lookup worked).
    await p.ev(
      `(()=>{const q=s=>document.querySelector(s);q('#rankRetry').classList.add('hidden');q('#scoreSubmit').classList.remove('hidden');q('#scoreSubmitTitle').textContent='TOP 10 달성!';q('#scoreStatus').textContent='현재 TOP 10 진입권입니다. 기록을 남겨주세요.';})()`,
    );
    await wait(150);
    const f = await p.ev(measure);
    assert.ok(
      f.top >= 0 && f.bottom <= f.vh,
      `${name}: with the record form the panel stays on screen (${f.top}–${f.bottom} of ${f.vh})`,
    );
    assert.equal(f.controls.length, 6, `${name}: name, message, submit and three buttons`);
    for (const c of f.controls)
      assert.ok(
        c.top >= 0 && c.bottom <= f.vh && c.onTop,
        `${name}: ${c.id} reachable with the record form: ${JSON.stringify(c)}`,
      );
    assert.deepEqual(p.errors, [], `${name}: page errors`);
    report.push(
      `${name} score ${score.px}px, panel ${Math.round(m.bottom - m.top)}px${f.scroll > 1 ? `, form scrolls ${f.scroll}px` : ""}`,
    );
    await p.close();
  }
  console.log(
    `PASS game over at 5 sizes: score headline, muted rank error with a working retry, panel on screen, every control reachable with the record form · ${report.join(" · ")}`,
  );
} finally {
  await closeTabs();
}
