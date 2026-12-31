import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { audio, audioReady, tone } from "./engine.js";

export const SONGS = ["board", "rush", "boss", "duo", "climb"];
// A two-bar build-up plays once, then 64 bars repeat. Files are at -16 LUFS; the built-in tune is at -20 with the bus at 5.
const SONG_LOOP = { start: 3.04, end: 100.32 };
const SONG_GAIN = 0.126;

export function stopSong() {
  if (!audio.source) return;
  audio.source.stop();
  audio.source = null;
}

function playSong() {
  if (audio.source || !audio.buffer) return;
  const source = audio.ctx.createBufferSource();
  const gain = audio.ctx.createGain();
  source.buffer = audio.buffer;
  source.loop = true;
  source.loopStart = SONG_LOOP.start;
  source.loopEnd = SONG_LOOP.end;
  gain.gain.value = SONG_GAIN;
  source.connect(gain).connect(audio.bgm);
  source.start();
  audio.source = source;
}

// Songs are downloaded only when picked. If that fails, the built-in tune plays.
async function loadSong() {
  const song = audio.song;
  if (!song || audio.buffer || audio.loading === song) return;
  audio.loading = song;
  try {
    const response = await fetch(`assets/bgm/${song}.mp3`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await audio.ctx.decodeAudioData(await response.arrayBuffer());
    if (audio.song === song) audio.buffer = buffer;
  } catch {
    if (audio.song === song) audio.failed = true;
  }
  if (audio.loading === song) audio.loading = null;
}

export function startBgm() {
  audioReady();
  if (!audio.ctx || audio.timer) return;
  const notes = [110, 0, 164.81, 196, 220, 196, 164.81, 0, 130.81, 0, 196, 246.94, 261.63, 246.94, 196, 0];
  const loop = () => {
    if ((!state.running && performance.now() >= audio.previewUntil) || party.session?.suspended) {
      stopSong();
      audio.timer = null;
      return;
    }
    audio.timer = setTimeout(loop, 190);
    if (audio.song && !audio.failed) {
      // A song would go on in a hidden tab or a locked phone.
      if (document.hidden) stopSong();
      else {
        loadSong();
        playSong();
      }
      return;
    }
    const n = notes[audio.step % notes.length];
    if (n) tone(n * 2, 0.16, "triangle", 0.055, 0.995, "bgm");
    if (audio.step % 4 === 0) tone(n || 110, 0.22, "sine", 0.08, 0.98, "bgm");
    audio.step++;
  };
  loop();
}
