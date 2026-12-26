// Builds the film's music from the game's own BGM notes, with the game's own synth.
// bgm.wav is the BGM as played; bgm-low.wav is the same tune through a low-pass, for chapter cards.
import { execFile, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { renderAudio } from "../../capture/audio.mjs";
import { DIR, options, ROOT } from "./lib.mjs";

const seconds = Number(options().named.seconds || 1200), out = path.join(DIR, "edit"), RATE = 48000, STEP = 0.19;
const source = readFileSync(path.join(ROOT, "game.js"), "utf8"), notes = JSON.parse(source.match(/let notes = (\[[^\]]+\])/)[1]);
if (notes.length !== 16 || !source.includes("setTimeout(loop, 190)")) throw new Error("the game's BGM changed: update scripts/bgm.mjs and src/core/time.ts");
// Same calls as startBgm() in game.js. Three passes; the middle one has settled and loops without a seam.
const tune = Array.from({ length: 48 }, (_, i) => { const n = notes[i % 16], at = 0.05 + i * STEP; return [n && { kind: "tone", at, freq: n * 2, duration: 0.16, type: "triangle", volume: 0.055, slide: 0.995 }, i % 4 === 0 && { kind: "tone", at, freq: n || 110, duration: 0.22, type: "sine", volume: 0.08, slide: 0.98 }]; }).flat().filter(Boolean);
const tone = (freq, duration, type, volume, slide, at = 0.02) => ({ kind: "tone", freq, duration, type, volume, slide, at }), noise = (duration, volume, at = 0.02) => ({ kind: "noise", duration, volume, at });
// sfx("capture"), sfx("death") and sfx("upgrade") in game.js.
const hits = { slam: [tone(180, 0.12, "sawtooth", 0.22, 0.55), tone(620, 0.09, "square", 0.11, 0.72), noise(0.07, 0.12)], boom: [tone(180, 0.6, "sawtooth", 0.25, 0.18), noise(0.28, 0.14)], rise: [tone(440, 0.13, "triangle", 0.16, 1.5), tone(660, 0.23, "sine", 0.13, 1.5)] };

const profile = mkdtempSync(path.join(tmpdir(), "imtc-bgm-"));
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--mute-audio", "--remote-debugging-port=0", "--user-data-dir=" + profile, "--no-first-run", "about:blank"], { stdio: "ignore" });
try {
  let port; for (let i = 0; i < 100 && !port; i++) { await new Promise((r) => setTimeout(r, 100)); try { port = readFileSync(path.join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]; } catch {} }
  if (!port) throw new Error("Chrome did not start");
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"), ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); };
  const ev = async (expression) => { const m = await new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, returnByValue: true, awaitPromise: true } })); }); if (m.result?.exceptionDetails || m.error) throw new Error(JSON.stringify(m)); return m.result.result.value; };
  for (const [name, list] of Object.entries(hits)) writeFileSync(path.join(out, name + ".wav"), await renderAudio(ev, list, 0.8));
  const wav = await renderAudio(ev, tune, 48 * STEP + 0.4), bar = Math.round(16 * STEP * RATE) * 4, start = 44 + Math.round((0.05 + 16 * STEP) * RATE) * 4;
  const loop = path.join(profile, "loop.pcm"); writeFileSync(loop, wav.subarray(start, start + bar));
  const make = (name, filter) => promisify(execFile)("ffmpeg", ["-y", "-loglevel", "error", "-f", "s16le", "-ar", String(RATE), "-ac", "2", "-stream_loop", "-1", "-i", loop, "-t", String(seconds), ...filter, "-c:a", "pcm_s16le", path.join(out, name)]);
  await Promise.all([make("bgm.wav", []), make("bgm-low.wav", ["-af", "lowpass=f=420:p=2,volume=4dB"])]);
  writeFileSync(path.join(out, "audio.json"), JSON.stringify({ seconds }) + "\n"); console.log(`${out}: bgm.wav, bgm-low.wav (${seconds}s), ${Object.keys(hits).join(".wav, ")}.wav`);
} finally { const gone = new Promise((r) => chrome.once("exit", r)); chrome.kill(); await gone; rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
