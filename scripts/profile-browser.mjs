// CPU cost of drawing the game, scene by scene. Needs a server and a headless Chrome:
//   node scripts/serve-static.mjs 8010 .
//   chrome --headless=new --mute-audio --remote-debugging-port=9225 --user-data-dir=<empty dir>
//   node scripts/profile-browser.mjs http://localhost:8010 [--port 9225] [--only idle,busy] [--seconds 3] [--profile] [--json]
// "cpu" is the processor time the whole page used (renderer + GPU process) per second of play:
// 1000 ms means one full core. It counts work, not waiting, so other programs disturb it less than frame rate.
// Add --disable-gpu to Chrome to see the cost of painting itself on the processor.
// --profile also lists the functions that took the most script time.
import { setTimeout as wait } from "node:timers/promises";
import { COUNT_DRAWS, exposeModules } from "./expose-modules.mjs";
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args[i + 1];
};
const base = args[0]?.startsWith("http") ? args[0] : "http://localhost:8010";
const port = opt("port", "9225");
const seconds = Number(opt("seconds", 3));
const only = opt("only")?.split(",");
const EXPOSE = exposeModules(
  "__perf",
  { S: "core/state.js#state", moves: "rules/movement.js#refreshMoves", openUpgrade: "rules/rewards.js#openUpgrade" },
  `window.__draws = 0; ${COUNT_DRAWS("window.__draws")}`,
);

class Socket {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.waiting = new Map();
    this.on = {};
    this.ready = new Promise((r) => (this.ws.onopen = r));
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id) {
        const p = this.waiting.get(m.id);
        this.waiting.delete(m.id);
        m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result);
      } else this.on[m.method]?.(m.params);
    };
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.waiting.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

const VIEWS = { desktop: [1440, 900, 2, false], phone: [390, 844, 3, true] };
// Each scene fixes the board, then keeps it that way while it is measured.
const HELP = `const {S,moves}=window.__perf, types=["pawn","knight","bishop","rook","queen"];
  const enemies=(n,traits)=>Array.from({length:n},(_,i)=>{const a=i*2.4,r=2+Math.sqrt(i)*1.15;return {x:Math.round(Math.cos(a)*r),y:Math.round(Math.sin(a)*r),type:types[i%5],hp:1+i%4,maxHp:4,vx:0,vy:0,...(traits&&i%3===0?{enemyTraits:["guardian"]}:{})};}).filter((e,i,all)=>(e.x||e.y)&&all.findIndex(o=>o.x===e.x&&o.y===e.y)===i);
  S.player.x=S.player.y=0;S.camera={x:0,y:0};S.items=[];S.terrain=[];S.particles=[];S.effects=[];S.trail=[];S.enemyTrail=[];S.flash=0;S.phase="player";S.elapsed=0;clearInterval(window.__keep);`;
const SCENES = {
  menu: "0",
  idle: `${HELP}S.enemies=enemies(12);moves();`,
  busy: `${HELP}S.enemies=enemies(45,true);S.showEnemyTrail=true;S.enemyTrail=S.enemies.slice(0,20).map(e=>({x1:e.x+2,y1:e.y+1,x2:e.x,y2:e.y}));moves();`,
  move: `${HELP}S.enemies=enemies(30);moves();window.__keep=setInterval(()=>{S.camera.x=2;S.camera.y=1;},100);`,
  effects: `${HELP}S.enemies=enemies(30);moves();const fx=["shockwave","magnet","royal","spark","echo","cross"];window.__keep=setInterval(()=>{
    S.effects=Array.from({length:18},(_,i)=>({type:fx[i%6],x:i%6-3,y:(i%5)-2,x2:i%4,y2:2,life:.3,max:.42}));
    S.particles=Array.from({length:180},(_,i)=>({x:i%9-4,y:i%7-3,vx:Math.cos(i)*3,vy:Math.sin(i)*3,life:.6,size:5,color:"#ff5577",shard:i%2===0}));},150);`,
  reward: `${HELP}S.enemies=enemies(30);moves();window.__perf.openUpgrade();`,
};

const browser = new Socket((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl);
await browser.ready;
const cpu = async () =>
  (await browser.send("SystemInfo.getProcessInfo")).processInfo
    .filter((p) => ["renderer", "GPU"].includes(p.type))
    .reduce((sum, p) => ({ ...sum, [p.type]: (sum[p.type] || 0) + p.cpuTime * 1000 }), {});
const rows = [];
for (const [view, [width, height, dpr, mobile]] of Object.entries(VIEWS)) {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank", newWindow: true });
  const page = new Socket(`ws://127.0.0.1:${port}/devtools/page/${targetId}`);
  await page.ready;
  const ev = async (expression) => {
    const r = await page.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await page.send("Runtime.enable");
  await page.send("Page.enable");
  await page.send("Network.enable");
  await page.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dpr, mobile });
  await page.send("Network.setBlockedURLs", { urls: ["*supabase.co*", "*cdn.jsdelivr.net*"] });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: EXPOSE });
  await page.send("Page.addScriptToEvaluateOnNewDocument", {
    source: "localStorage.setItem('its-my-turn-tutorial-seen','1')",
  });
  await page.send("Page.navigate", { url: `${base}/index.html` });
  for (let n = 0; n < 200 && !(await ev("Boolean(window.__perf)")); n++) await wait(50);
  await wait(1000);
  for (const [scene, setup] of Object.entries(SCENES)) {
    if (only && !only.includes(scene)) continue;
    if (scene !== "menu" && !(await ev("window.__perf.S.running"))) {
      await ev("document.querySelector('#startButton').click()");
      await wait(200);
      await ev("document.querySelector('.piece-choice[data-piece=queen]').click()");
      await wait(300);
    }
    await ev(`(()=>{${setup}})()`);
    await wait(700);
    if (args.includes("--profile")) {
      await page.send("Profiler.enable");
      await page.send("Profiler.start");
    }
    const before = await cpu();
    const started = performance.now();
    const drawn = await ev("window.__draws");
    await wait(seconds * 1000);
    const after = await cpu();
    const took = (performance.now() - started) / 1000;
    const draws = (await ev("window.__draws")) - drawn;
    const row = {
      view,
      scene,
      "cpu ms/s": Math.round((after.renderer - before.renderer + after.GPU - before.GPU) / took),
      "page ms/s": Math.round((after.renderer - before.renderer) / took),
      "gpu process ms/s": Math.round((after.GPU - before.GPU) / took),
      "draws/s": Math.round(draws / took),
    };
    rows.push(row);
    if (args.includes("--profile")) {
      const { profile } = await page.send("Profiler.stop");
      const self = new Map();
      const byId = new Map(profile.nodes.map((n) => [n.id, n.callFrame.functionName || "(anonymous)"]));
      profile.samples.forEach((id, i) =>
        self.set(byId.get(id), (self.get(byId.get(id)) || 0) + profile.timeDeltas[i] / 1000),
      );
      console.log(
        view,
        scene,
        [...self]
          .filter(([name]) => !["(idle)", "(program)"].includes(name))
          .sort((a, b) => b[1] - a[1])
          .slice(0, 9)
          .map(([name, ms]) => `${name} ${(ms / took).toFixed(1)}`)
          .join(" · "),
        "(script ms/s)",
      );
    }
  }
  await browser.send("Target.closeTarget", { targetId });
}
args.includes("--json") ? console.log(JSON.stringify(rows)) : console.table(rows);
process.exit(0);
