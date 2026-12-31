// Builds the films' music (songs.mjs) and their three hits (the game's own sound effects) into <films>/edit.
// <song>.wav is the song; <song>-low.wav is the same through a low-pass, for quiet cards. npm run bgm -- --only rush,boss
// --game also writes the songs the player can pick in the game (assets/bgm/<song>.mp3).
import { execFile, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { renderAudio } from "../../capture/audio.mjs";
import { measure } from "./level.mjs";
import { DIR, options, ROOT } from "./lib.mjs";
import { BODY, INTRO, play, SONGS, STEP } from "./songs.mjs";

const out = path.join(DIR, "edit");
const RATE = 48000;
const { named } = options();
const only = named.only?.split(",") ?? Object.keys(SONGS);
const LOUD = -16;
if (!readFileSync(path.join(ROOT, "src/audio/music.js"), "utf8").includes("setTimeout(loop, 190)"))
  throw new Error("the game's BGM tempo changed: update scripts/songs.mjs and src/core/time.ts");
const tone = (freq, duration, type, volume, slide, at = 0.02) => ({
  kind: "tone",
  freq,
  duration,
  type,
  volume,
  slide,
  at,
});
const noise = (duration, volume, at = 0.02) => ({ kind: "noise", duration, volume, at });
// sfx("capture"), sfx("death") and sfx("upgrade") in src/audio/sound-effects.js.
const hits = {
  slam: [tone(180, 0.12, "sawtooth", 0.22, 0.55), tone(620, 0.09, "square", 0.11, 0.72), noise(0.07, 0.12)],
  boom: [tone(180, 0.6, "sawtooth", 0.25, 0.18), noise(0.28, 0.14)],
  rise: [tone(440, 0.13, "triangle", 0.16, 1.5), tone(660, 0.23, "sine", 0.13, 1.5)],
};

const profile = mkdtempSync(path.join(tmpdir(), "imtc-bgm-"));
const chrome = spawn(
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  [
    "--headless=new",
    "--mute-audio",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "about:blank",
  ],
  { stdio: "ignore" },
);
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    await new Promise((r) => setTimeout(r, 100));
    try {
      port = readFileSync(path.join(profile, "DevToolsActivePort"), "utf8").split("\n")[0];
    } catch {}
  }
  if (!port) throw new Error("Chrome did not start");
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const wait = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    wait.get(m.id)?.(m);
  };
  const ev = async (expression) => {
    const m = await new Promise((r) => {
      wait.set(++id, r);
      ws.send(
        JSON.stringify({
          id,
          method: "Runtime.evaluate",
          params: { expression, returnByValue: true, awaitPromise: true },
        }),
      );
    });
    if (m.result?.exceptionDetails || m.error) throw new Error(JSON.stringify(m));
    return m.result.result.value;
  };
  for (const [name, list] of Object.entries(hits))
    writeFileSync(path.join(out, `${name}.wav`), await renderAudio(ev, list, 0.8));
  const run = promisify(execFile);
  for (const name of only) {
    const pcm = path.join(profile, `${name}.pcm`);
    const raw = path.join(profile, `${name}.wav`);
    const read = ["-y", "-loglevel", "error"];
    if (!SONGS[name]) throw new Error(`no such song: ${name}`);
    writeFileSync(
      pcm,
      Buffer.from(await ev(`(${play})(${JSON.stringify(SONGS[name])}, ${INTRO}, ${BODY}, ${STEP})`), "base64"),
    );
    await run("ffmpeg", [...read, "-f", "s16le", "-ar", String(RATE), "-ac", "2", "-i", pcm, raw]);
    // Every song equally loud, so changing song never changes the balance with the game's sounds.
    const gain = LOUD - measure(raw).lufs;
    const file = (n) => path.join(out, `${n}.wav`);
    await Promise.all([
      run("ffmpeg", [...read, "-i", raw, "-af", `volume=${gain}dB`, file(name)]),
      run("ffmpeg", [...read, "-i", raw, "-af", `volume=${gain}dB,lowpass=f=420:p=2`, file(`${name}-low`)]),
    ]);
    if (named.game)
      await run("ffmpeg", [
        ...read,
        "-i",
        file(name),
        "-map_metadata",
        "-1",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "112k",
        path.join(ROOT, "assets/bgm", `${name}.mp3`),
      ]);
    console.log(name, "peak", measure(file(name)).peak.toFixed(1));
  }
  writeFileSync(path.join(out, "audio.json"), `${JSON.stringify({ seconds: (INTRO + BODY) * STEP })}\n`);
} finally {
  const gone = new Promise((r) => chrome.once("exit", r));
  chrome.kill();
  await gone;
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
