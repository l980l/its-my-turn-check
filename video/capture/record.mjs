// Records scenes frame by frame: node video/capture/record.mjs [--lang en] [--fps 60] [--out dir] [--only id,id] <scene.mjs>...
// Each scene gives <id>.mp4 (no sound), <id>.sfx.wav, <id>.bgm.wav and <id>.json. See video/scenes/README.md.
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "./server.mjs";
import { renderAudio } from "./audio.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
// The game's language never comes from this computer: Korean unless --lang en. English clips have a folder of their own.
const LANG = option("lang", "ko");
if (!["ko", "en"].includes(LANG)) throw new Error("--lang is ko or en");
const KOREAN = path.join(homedir(), "Movies/its-my-turn-check");
const HOME = process.env.IMTC_DIR || (LANG === "en" ? path.join(KOREAN, "en") : KOREAN);
const FPS = Number(option("fps", 60));
const OUT = path.resolve(option("out", path.join(HOME, "clips")));
if (LANG === "en" && OUT === path.join(KOREAN, "clips")) throw new Error("this folder holds the Korean clips");
const ONLY = option("only", "");
const VIEWS = {
  close: { width: 1280, height: 720, scale: 1.5 },
  pc: { width: 1920, height: 1080, scale: 1 },
  portrait: { width: 390, height: 844, scale: 2, phone: true },
  landscape: { width: 844, height: 390, scale: 2, phone: true },
  half: { width: 640, height: 720, scale: 1.5 },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// At most three recorders run on this computer at once; the rest wait here.
async function slot() {
  const dir = path.join(tmpdir(), "imtc-slots");
  await mkdir(dir, { recursive: true });
  for (let told = false; ; await sleep(1000)) {
    for (let i = 0; i < 3; i++) {
      const file = path.join(dir, String(i));
      const owner = Number(await readFile(file, "utf8").catch(() => 0));
      if (owner) {
        try {
          process.kill(owner, 0);
          continue;
        } catch (_) {
          await rm(file, { force: true });
        }
      }
      try {
        await writeFile(file, String(process.pid), { flag: "wx" });
        return () => rmSync(file, { force: true });
      } catch (_) {}
    }
    if (!told) {
      told = true;
      console.log("waiting for a free recorder slot");
    }
  }
}
async function launch() {
  const profile = await mkdtemp(path.join(tmpdir(), "imtc-rec-"));
  const chrome = spawn(
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    [
      "--headless=new",
      "--mute-audio",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--hide-scrollbars",
      "--disable-renderer-backgrounding",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--force-color-profile=srgb",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  process.once("exit", () => chrome.kill());
  let port;
  for (let i = 0; i < 300 && !port; i++) {
    await sleep(100);
    port = await readFile(path.join(profile, "DevToolsActivePort"), "utf8").then(
      (t) => t.split("\n")[0],
      () => null,
    );
  }
  if (!port) throw new Error("Chrome did not start");
  return {
    base: `http://127.0.0.1:${port}`,
    async close() {
      const gone = new Promise((r) => chrome.once("exit", r));
      chrome.kill();
      await gone;
      await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
async function openPage(browser) {
  // A window of its own: a tab behind another one is not drawn, and its screenshot never returns.
  const { webSocketDebuggerUrl } = await (await fetch(`${browser.base}/json/version`)).json();
  const control = new WebSocket(webSocketDebuggerUrl);
  await new Promise((r) => (control.onopen = r));
  const targetId = await new Promise((r) => {
    control.onmessage = (e) => r(JSON.parse(e.data).result.targetId);
    control.send(
      JSON.stringify({ id: 1, method: "Target.createTarget", params: { url: "about:blank", newWindow: true } }),
    );
  });
  control.close();
  const target = (await (await fetch(`${browser.base}/json/list`)).json()).find((t) => t.id === targetId);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
    }
    if (m.method === "Runtime.exceptionThrown")
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
      errors.push(m.params.args.map((a) => a.description || a.value).join(" "));
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const ev = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await send("Runtime.enable");
  await send("Page.enable");
  return { send, ev, errors, close: () => fetch(`${browser.base}/json/close/${target.id}`).catch(() => {}) };
}
function encoder(file) {
  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-c:v",
      "mjpeg",
      "-framerate",
      String(FPS),
      "-i",
      "-",
      "-vf",
      "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv,format=yuv420p",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "14",
      "-colorspace",
      "bt709",
      "-color_primaries",
      "bt709",
      "-color_trc",
      "bt709",
      "-threads",
      "2",
      "-movflags",
      "+faststart",
      file,
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const done = new Promise((resolve, reject) =>
    ff.on("exit", (code) => (code ? reject(new Error(`ffmpeg exit ${code}`)) : resolve())),
  );
  done.catch(() => {});
  return {
    async write(buffer) {
      if (!ff.stdin.write(buffer)) await new Promise((r) => ff.stdin.once("drain", r));
    },
    async end() {
      ff.stdin.end();
      await done;
    },
  };
}

async function record(scene, browser, server, dir) {
  const count = scene.page === "online" ? 2 : 1;
  const names = count === 2 ? [`${scene.id}.p1`, `${scene.id}.p2`] : [scene.id];
  const view = { ...VIEWS[scene.view || "pc"], ...(scene.size || {}) };
  const pages = [];
  const pens = [];
  const marks = [];
  let frames = 0;
  let rolling = false;
  let started = null;
  const ms = 1000 / FPS;
  try {
    for (let i = 0; i < count; i++) {
      const page = await openPage(browser);
      pages.push(page);
      await page.send("Emulation.setDeviceMetricsOverride", {
        width: view.width,
        height: view.height,
        deviceScaleFactor: view.scale,
        mobile: Boolean(view.phone),
      });
      if (view.phone) await page.send("Emulation.setTouchEmulationEnabled", { enabled: true });
      await page.send("Emulation.setFocusEmulationEnabled", { enabled: true });
      await page.send("Network.enable");
      await page.send("Network.setBlockedURLs", { urls: ["*supabase.co*", "*jsdelivr.net*"] });
      // Every document, frames included, finds its language saved before the game reads it.
      await page.send("Page.addScriptToEvaluateOnNewDocument", {
        source: `window.__lang=${JSON.stringify(LANG)};try{localStorage.setItem("its-my-turn-lang-v1",__lang)}catch(_){}`,
      });
      await page.send("Page.addScriptToEvaluateOnNewDocument", {
        source: await readFile(path.join(here, "inject.js"), "utf8"),
      });
      await page.send("Page.addScriptToEvaluateOnNewDocument", {
        source: `if(window.parent===window)__clock.seed=${(scene.seed || 1) + i * 977};`,
      });
      await page.send("Page.navigate", {
        url: server.url + (scene.page === "coop" || count === 2 ? "/coop.html" : "/index.html"),
      });
    }
    const step = async (capture) => {
      // Both tabs move together, so an online match stays in step.
      const shots = await Promise.all(
        pages.map(async (page) => {
          await page.ev(`__clock.step(${ms})`);
          // At a device scale other than 1, Chrome's own hover updates land at the position divided by the scale and light up the wrong button. Saying where the mouse is again puts it right.
          if (capture && page.mouse) await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...page.mouse });
          return capture
            ? Buffer.from(
                (await page.send("Page.captureScreenshot", { format: "jpeg", quality: 94, optimizeForSpeed: true }))
                  .data,
                "base64",
              )
            : null;
        }),
      );
      if (capture) {
        for (const [i, shot] of shots.entries()) await pens[i].write(shot);
        frames++;
      }
    };
    const ready =
      count === 2 || scene.page === "coop"
        ? "Boolean(document.querySelector('#coopFrame0')?.contentWindow?.CoopGame)"
        : "Boolean(window.__S&&window.__G)";
    for (const page of pages) {
      let ok = false;
      for (let i = 0; i < 200 && !ok; i++) {
        await sleep(40);
        ok = await page.ev(`document.readyState==='complete'&&${ready}`).catch(() => false);
        if (ok) break;
        await page.ev("window.__clock?.step(16)").catch(() => {});
      }
      if (!ok) throw new Error(`page did not load: ${page.errors.join("; ")}`);
      await page.ev("document.fonts.ready.then(()=>true)");
    }
    for (let i = 0; i < 20; i++) await step(false);

    const api = (page, index) => {
      const at = { x: view.width * 0.62, y: view.height * 0.8 };
      let cursor = false;
      const place = async (down = false) => {
        if (cursor) await page.ev(`window.__cursor(${at.x},${at.y},${down})`);
      };
      const point = async (target, frame) => {
        if (typeof target === "object" && "cell" in target)
          return page.ev(
            `__cellPoint(${target.cell[0]},${target.cell[1]},${JSON.stringify(target.frame || frame || null)})`,
          );
        if (typeof target === "object") return target;
        const p = await page.ev(`__elPoint(${JSON.stringify(target)},${JSON.stringify(frame || null)})`);
        if (!p) throw new Error(`not on screen: ${target}`);
        return p;
      };
      const me = {
        ev: page.ev,
        view,
        index,
        stage: (options) => page.ev(`__stage(${JSON.stringify(options)})`),
        async cursor(on = true) {
          cursor = on;
          await page.ev(`(${cursorScript})(${on},${Boolean(view.phone)})`);
          await place();
        },
        async move(target, time = 420, frame) {
          // Scenes give their times for an unhurried hand; the pointer runs at twice that. Short steps, like a dragged slider, stay.
          const to = await point(target, frame);
          const from = { ...at };
          const n = Math.max(1, Math.round((time < 100 ? time : time / 2) / ms));
          for (let i = 1; i <= n; i++) {
            const k = i / n;
            const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
            at.x = from.x + (to.x - from.x) * e;
            at.y = from.y + (to.y - from.y) * e;
            if (!view.phone)
              await page.send("Input.dispatchMouseEvent", {
                type: "mouseMoved",
                ...(page.mouse = { x: at.x, y: at.y }),
              });
            await place();
            await t.frame();
          }
        },
        async click(target, { time = 420, hold = 40, frame } = {}) {
          if (target) await me.move(target, time, frame);
          if (target && !(typeof target === "object" && !("cell" in target)))
            Object.assign(at, await point(target, frame));
          await place(true);
          if (view.phone)
            await page.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: at.x, y: at.y }] });
          else {
            await page.send("Input.dispatchMouseEvent", {
              type: "mousePressed",
              x: at.x,
              y: at.y,
              button: "left",
              clickCount: 1,
            });
            page.mouse = { x: at.x, y: at.y, button: "left", buttons: 1 };
          }
          await t.wait(hold);
          if (view.phone) {
            await page.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
            await sleep(30);
          } else {
            await page.send("Input.dispatchMouseEvent", {
              type: "mouseReleased",
              x: at.x,
              y: at.y,
              button: "left",
              clickCount: 1,
            });
            page.mouse = { x: at.x, y: at.y };
          }
          await place(false);
        },
        clickCell: (x, y, options) => me.click({ cell: [x, y] }, options),
        async type(text, gap = 90) {
          for (const ch of text) {
            await page.send("Input.insertText", { text: ch });
            await t.wait(gap);
          }
        },
        async until(expression, limit = 8000) {
          for (let left = limit; left > 0; left -= ms) {
            if (await page.ev(`Boolean(${expression})`)) return;
            await t.frame();
          }
          throw new Error(`never became true: ${expression}`);
        },
      };
      return me;
    };
    const t = {
      fps: FPS,
      lang: LANG,
      /** Text a scene types: the Korean or the English one. */
      T: (ko, en) => (LANG === "en" ? en : ko),
      frame: () => step(rolling),
      async wait(time) {
        for (let i = Math.round(time / ms); i > 0; i--) await step(rolling);
      },
      // Nothing is recorded before roll(): stage the board first, then roll.
      async roll() {
        if (started != null) throw new Error("roll() twice");
        started = await pages[0].ev("__clock.now");
        for (const page of pages) await page.ev("__clock.sounds.length=0");
        for (const name of names) pens.push(encoder(path.join(dir, `${name}.tmp.mp4`)));
        rolling = true;
      },
      mark(name) {
        marks.push({ name, at: +(frames / FPS).toFixed(3) });
      },
      async still(name) {
        const s = await pages[0].send("Page.captureScreenshot", { format: "png" });
        await writeFile(path.join(dir, `${scene.id}.${name}.png`), Buffer.from(s.data, "base64"));
      },
    };
    const apis = pages.map(api);
    if (count === 2) await scene.run(t, apis[0], apis[1]);
    else await scene.run(Object.assign(Object.create(apis[0]), t));
    if (started == null) throw new Error("the scene never called roll()");
    rolling = false;
    for (const pen of pens) await pen.end();
    const errors = pages.flatMap((p) => p.errors).filter((e) => !/ERR_BLOCKED_BY_CLIENT/.test(e));
    if (errors.length) throw new Error(`page errors: ${[...new Set(errors)].slice(0, 3).join(" | ")}`);
    const length = frames / FPS;
    const heard = await pages[0].ev(`JSON.stringify(__clock.sounds)`).then(JSON.parse);
    const sounds = heard.map((s) => ({ ...s, at: (s.at - started) / 1000 })).filter((s) => s.at >= 0 && s.at < length);
    const audioPage = await openPage(browser);
    pages.push(audioPage);
    for (const bus of ["sfx", "bgm"])
      await writeFile(
        path.join(dir, `${scene.id}.${bus}.wav`),
        await renderAudio(
          audioPage.ev,
          sounds.filter((s) => s.bus === bus),
          length,
        ),
      );
    for (const name of names) await rename(path.join(dir, `${name}.tmp.mp4`), path.join(dir, `${name}.mp4`));
    const info = {
      id: scene.id,
      title: scene.title || "",
      caption: scene.caption || "",
      view: scene.view || "pc",
      files: names.map((n) => `${n}.mp4`),
      width: Math.floor((view.width * view.scale) / 2) * 2,
      height: Math.floor((view.height * view.scale) / 2) * 2,
      fps: FPS,
      seconds: length,
      marks,
    };
    await writeFile(path.join(dir, `${scene.id}.json`), `${JSON.stringify(info, null, 2)}\n`);
    return info;
  } catch (error) {
    for (const pen of pens) await pen.end().catch(() => {});
    for (const name of names) await rm(path.join(dir, `${name}.tmp.mp4`), { force: true });
    throw error;
  } finally {
    for (const page of pages) await page.close();
  }
}
// Arrow on desktop, soft ring on phones. A popover stays above dialogs.
const cursorScript = String((on, phone) => {
  let el = document.querySelector("#__cursor");
  if (!on) {
    el?.remove();
    window.__cursor = () => {};
    return;
  }
  if (el) return;
  el = document.createElement("div");
  el.id = "__cursor";
  el.popover = "manual";
  el.style.cssText =
    "position:fixed;inset:auto;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;width:0;height:0;color:inherit";
  el.innerHTML = phone
    ? '<i style="position:absolute;left:-19px;top:-19px;width:38px;height:38px;border-radius:50%;background:#ffffff55;border:2px solid #ffffffcc;box-sizing:border-box"></i>'
    : '<svg width="34" height="34" viewBox="0 0 24 24" style="position:absolute;left:-4px;top:-3px;filter:drop-shadow(0 2px 4px #000a)"><path d="M3 2l7.5 19 2.6-8 8-2.6z" fill="#fff" stroke="#101325" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  document.body.append(el);
  el.showPopover();
  let dialogs = 0;
  window.__cursor = (x, y, down) => {
    const open = document.querySelectorAll("dialog[open]").length;
    if (open !== dialogs) {
      dialogs = open;
      el.hidePopover();
      el.showPopover();
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.firstElementChild.style.scale = down ? ".8" : "1";
    if (phone) el.firstElementChild.style.opacity = down ? "1" : ".45";
  };
});

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => process.exit(1));
const release = await slot();
process.once("exit", release);
const server = await serve(root);
const browser = await launch();
let failed = 0;
try {
  for (const file of args) {
    const only = ONLY;
    const scenes = [(await import(pathToFileURL(path.resolve(file)))).default]
      .flat()
      .filter((s) => !only || only.split(",").includes(s.id));
    const dir = path.join(OUT, path.basename(path.dirname(path.resolve(file))));
    await mkdir(dir, { recursive: true });
    for (const scene of scenes) {
      const from = Date.now();
      try {
        const info = await record(scene, browser, server, dir);
        console.log(
          `ok   ${scene.id}  ${info.seconds.toFixed(1)}s of video in ${((Date.now() - from) / 1000).toFixed(0)}s`,
        );
      } catch (error) {
        failed++;
        console.log(`FAIL ${scene.id}  ${error.stack?.split("\n").slice(0, 3).join(" ")}`);
      }
    }
  }
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
