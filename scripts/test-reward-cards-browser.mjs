// Run against a local server (npm run serve:test) and headless Chrome on CDP port 9225.
// Reward cards show what each trait does, or what an upgrade changes, in text of at least
// 12px that stays inside the card; the panel fits without scrolling; an opened description
// is shown whole instead of squeezed to a sliver (landscape phones, 11-23 UI review P2).
// the test imports S, openUpgrade and renderChoices; nothing is
// written back.
import assert from "node:assert/strict";
import { exposeModules } from "./expose-modules.mjs";

const EXPOSE = exposeModules("__reward", {
  S: "core/state.js#state",
  openUpgrade: "rules/rewards.js#openUpgrade",
  renderChoices: "ui/reward-screen.js#renderChoices",
  TraitSystem: "rules/traits.js#*",
});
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
  for (let n = 0; n < 100 && !(await ev("Boolean(window.__reward)")); n++) await wait(50);
  assert.ok(await ev("Boolean(window.__reward)"), "the test reached the game's modules");
  return { ev, errors, close: () => Promise.race([send("Page.close").catch(() => {}), wait(500)]) }; // the socket can drop before Page.close answers
}

// Fixed cards: the longest brief, and an upgrade whose description is the longest.
const scenarios = {
  fresh: {
    traits: [],
    levels: {},
    rank: 2,
    options: [
      ["circuitSovereign", 1],
      ["longStride", 1],
      ["slipstream", 1],
    ],
  },
  upgrade: {
    traits: ["circuitSovereign", "longStride", "chainSpark", "shockwave", "magnet", "fork"],
    levels: { circuitSovereign: 2, longStride: 2, chainSpark: 1, shockwave: 5, magnet: 5, fork: 5 },
    rank: 8,
    options: [
      ["circuitSovereign", 3],
      ["longStride", 3],
      ["chainSpark", 2],
    ],
  },
};
const open = (s) => `(()=>{const {S,openUpgrade,renderChoices,TraitSystem}=window.__reward;
  Object.assign(S.player,{traits:${JSON.stringify(s.traits)},traitLevels:${JSON.stringify(s.levels)},rank:${s.rank}});S.phase='player';openUpgrade(false);
  ${s.options ? `S.upgradeOptions=${JSON.stringify(s.options)}.map(([id,level])=>TraitSystem.atLevel(id,level));renderChoices();` : ""}S.upgradeLock=0;})()`;
const measure = `(()=>{const z=parseFloat(getComputedStyle(document.querySelector('#app')).getPropertyValue('--ui-scale'))||1;
  const px=(el)=>+(parseFloat(getComputedStyle(el).fontSize)*z).toFixed(1);
  const panel=document.querySelector('#upgradeScreen .panel'),pr=panel.getBoundingClientRect(),det=document.querySelector('#upgradeDetail'),dr=det.getBoundingClientRect();
  const cards=[...document.querySelectorAll('.upgrade-choice')].filter(c=>c.offsetParent);
  return {innerHeight,pageOverflow:document.scrollingElement.scrollWidth-innerWidth,
    panel:{top:pr.top,bottom:pr.bottom,over:panel.scrollHeight-panel.clientHeight},
    cards:cards.map(c=>{const r=c.getBoundingClientRect(),e=c.querySelector('.choice-effect'),er=e.getBoundingClientRect();
      return {height:r.height,name:px(c.querySelector('strong')),level:px(c.querySelector('span')),
        effect:!e.offsetParent?null:{text:e.textContent,size:px(e),inside:er.left>=r.left-0.5&&er.right<=r.right+0.5&&er.top>=r.top-0.5&&er.bottom<=r.bottom+0.5,clipped:e.scrollWidth>e.clientWidth+1}};}),
    detail:det.classList.contains('hidden')?null:{height:det.clientHeight,content:det.scrollHeight,cap:parseFloat(getComputedStyle(det).maxHeight)||Infinity,
      inView:dr.top>=Math.max(pr.top,0)-1&&dr.bottom<=Math.min(pr.bottom,innerHeight)+1}};})()`;

try {
  const sizes = [
    ["desktop", 1440, 900, false],
    ["phone 390", 390, 844, true],
    ["phone 320", 320, 568, true],
    ["landscape phone", 844, 390, true],
    ["landscape with browser bars", 844, 330, true],
  ];
  for (const [name, width, height, mobile] of sizes) {
    const p = await page(width, height, mobile);
    await p.ev("document.querySelector('#startButton').click()");
    await wait(200);
    await p.ev("document.querySelector('.piece-choice[data-piece=queen]').click()");
    await wait(300);
    for (const [kind, scenario] of Object.entries(scenarios)) {
      await p.ev(open(scenario));
      await wait(250);
      const at = `${name} ${kind}: `;
      const r = await p.ev(measure);
      const want = await p.ev(
        `(({TraitSystem})=>${JSON.stringify(scenario.options)}.map(([id,level])=>${kind === "fresh"} ? TraitSystem.atLevel(id,level).brief : TraitSystem.changeNote(id,level-1,level)))(window.__reward)`,
      );
      assert.equal(r.cards.length, 3, `${at}three cards`);
      r.cards.forEach((card, i) => {
        assert.ok(card.effect, `${at}card ${i} shows its effect line`);
        assert.equal(card.effect.text, want[i], `${at}card ${i} effect text`);
        assert.ok(
          card.effect.size >= 12 && card.name >= 12 && card.level >= 12,
          `${at}card text is at least 12px: ${JSON.stringify(card)}`,
        );
        assert.ok(
          card.effect.inside && !card.effect.clipped,
          `${at}the effect line stays inside card ${i}: ${JSON.stringify(card)}`,
        );
      });
      const heights = r.cards.map((card) => card.height);
      assert.ok(Math.max(...heights) - Math.min(...heights) <= 1, `${at}the cards share one height: ${heights}`);
      assert.ok(
        r.panel.over <= 1 && r.panel.top >= -0.5 && r.panel.bottom <= r.innerHeight + 0.5,
        `${at}the panel fits without scrolling: ${JSON.stringify(r.panel)}`,
      );
      assert.ok(r.pageOverflow <= 0, `${at}no sideways scroll`);
      // The details button opens the full text whole and in view, even when the panel must scroll.
      await p.ev("document.querySelector('.upgrade-info[data-choice=\"0\"]').click()");
      await wait(250);
      const d = (await p.ev(measure)).detail;
      assert.ok(d, `${at}the description opens`);
      assert.ok(
        d.height >= Math.min(d.content, d.cap) - 1,
        `${at}the description is not squeezed: ${JSON.stringify(d)}`,
      );
      assert.ok(d.inView, `${at}the opened description is in view: ${JSON.stringify(d)}`);
      await p.ev("document.querySelector('.upgrade-info[data-choice=\"0\"]').click()");
      await wait(100);
    }
    if (mobile && width < 561) {
      // Other rewards share the card style: the score bonus card reads at 12px on phones too.
      await p.ev(
        open({
          traits: ["shockwave", "diagonalBurst", "longStride", "royalStep", "magnet", "chainSpark"],
          levels: { shockwave: 5, diagonalBurst: 5, longStride: 5, royalStep: 5, magnet: 5, chainSpark: 5 },
          rank: 8,
        }),
      );
      await wait(250);
      const bonus = await p.ev(measure);
      assert.equal(await p.ev("window.__reward.S.upgradeMode"), "bonus");
      assert.ok(
        bonus.cards.length === 1 && bonus.cards[0].name >= 12 && bonus.cards[0].level >= 12 && !bonus.cards[0].effect,
        `${name} score bonus card: 12px text, no effect line: ${JSON.stringify(bonus.cards)}`,
      );
    }
    assert.deepEqual(p.errors, [], `${name}: no page errors`);
    await p.close();
  }
  console.log(
    "PASS reward cards at 5 sizes: effect line at 12px+ inside every card, equal heights, panel fits, descriptions open whole and in view, 12px bonus card on phones",
  );
} catch (error) {
  console.error(error);
  await closeTabs();
  process.exit(1);
}
process.exit(0);
