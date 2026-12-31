// Run against a local server and a disposable headless Chrome on CDP port 9225.
// Pages through HOW TO PLAY and checks the panel keeps one size and button layout.
import assert from "node:assert/strict";
const base = process.argv[2] || "http://localhost:8000";
const target = await (await fetch("http://127.0.0.1:9225/json/new?about:blank", { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));
let serial = 0;
const pending = new Map();
const errors = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    m.error ? p.reject(m.error) : p.resolve(m.result);
  }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails);
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++serial;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const ev = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const layout = () =>
  ev(`(()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round).join(",")};
  return {title:document.querySelector('#tutorialTitle').textContent,copy:document.querySelector('#tutorialCopy').textContent,words:document.querySelector('#tutorialCopy').textContent+' '+document.querySelector('#tutorialVisual').textContent,panel:r('.tutorial-panel'),buttons:['#tutorialPrev','#tutorialSkip','#tutorialNext'].map(r).join(" "),
  close:(()=>{const p=document.querySelector('.tutorial-panel').getBoundingClientRect(),c=document.querySelector('#tutorialSkip').getBoundingClientRect();return {top:c.top-p.top,right:p.right-c.right,text:document.querySelector('#tutorialSkip').textContent.trim()}})(),
  shots:[...document.querySelectorAll('.tutorial-shot')].map(i=>i.complete&&i.naturalWidth>0),
  order:[...document.querySelectorAll('.tutorial-actions button')].map(b=>b.id).join(","),next:document.querySelector('#tutorialNext').textContent,
  scenes:[...document.querySelectorAll('[data-tutorial-scene]')].map(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let lit=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>300)lit++;return lit})}})()`);
try {
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Network.setBlockedURLs", { urls: ["*supabase.co*"] });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 568],
  ]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 621 });
    await send("Page.navigate", { url: `${base}/index.html` });
    for (let i = 0; i < 100; i++) {
      if (await ev("document.readyState==='complete'")) break;
      await wait(50);
    }
    await ev("document.fonts.ready");
    await ev("document.querySelector('#tutorialButton').click()");
    await wait(100);
    const pages = [];
    for (let i = 0; i < 8; i++) {
      await ev("Promise.all([...document.querySelectorAll('.tutorial-shot')].map(i=>i.decode().catch(()=>{})))");
      pages.push(await layout());
      const step = await ev("document.querySelector('#tutorialStep').textContent");
      await ev("document.querySelector('#tutorialNext').click()");
      for (
        let n = 0;
        n < 40 && i < 7 && (await ev("document.querySelector('#tutorialStep').textContent")) === step;
        n++
      )
        await wait(25);
    }
    const tag = `${width}x${height}`;
    pages.forEach((page, i) => {
      assert.equal(page.order, "tutorialPrev,tutorialNext", `${tag} bottom buttons read 이전 · 다음`);
      assert.ok(
        page.close.text === "×" && page.close.top < 30 && page.close.right < 30,
        `${tag} close is an × in the top-right corner`,
      );
      page.shots.forEach((loaded, n) => assert.ok(loaded, `${tag} screenshot ${n} on page ${i + 1} loads`));
      assert.equal(page.panel, pages[0].panel, `${tag} panel keeps its size on page ${i + 1}`);
      assert.equal(page.buttons, pages[0].buttons, `${tag} buttons stay put on page ${i + 1}`);
      assert.ok(!/(요|다|세요)$/.test(page.title), `${tag} title is a noun phrase: ${page.title}`);
      assert.doesNotMatch(page.words, /웨이브|박자|적 말/, `${tag} page ${i + 1} uses 턴 and 기물`);
      page.scenes.forEach((lit, n) => assert.ok(lit > 20, `${tag} board scene ${n} on page ${i + 1} is drawn`));
    });
    const page = (title) => pages.find((p) => p.title === title);
    assert.equal(page("필드 아이템").scenes.length, 5, "every field item is shown on the board");
    assert.equal(page("특수 지형").scenes.length, 4, "every terrain type is shown on the board");
    ["이동과 공격", "적 내구도", "적 이동 거리", "적 특성", "보스 몬스터"].forEach((title) =>
      assert.ok(page(title)?.shots.length > 0, `${tag} ${title} uses an in-game screenshot`),
    );
    assert.match(page("적 이동 거리").copy, /룩·비숍·퀸은 직선으로 최대 3칸/, "the guide states the enemy slide limit");
    assert.match(page("필드 아이템").words, /현재 턴 × 100점/, "the chest pays per turn");
    assert.equal(pages[0].title, "시작 기물", "the guide opens with the start piece choice");
    assert.match(pages[0].copy, /배율/, "the guide explains the score multiplier");
    assert.equal(pages.at(-1).title, "특수 지형");
    assert.equal(pages.at(-1).next, "닫기", "the last page's right button closes the guide");
    assert.equal(
      await ev("document.querySelector('#tutorialScreen').classList.contains('hidden')"),
      true,
      "닫기 on the last page closes the guide",
    );
  }
  assert.deepEqual(errors, []);
  console.log("tutorial browser ok");
} finally {
  await fetch(`http://127.0.0.1:9225/json/close/${target.id}`);
  ws.close();
}
