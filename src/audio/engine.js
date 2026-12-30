const legacyVolumeRaw = localStorage.getItem("checkbeat-volume-v5");
const legacyVolume = legacyVolumeRaw === null ? NaN : Number(legacyVolumeRaw);
// A missing key must fall back to the default; Number(null) would read as 0% (muted).
const readVolume = (key) => {
  const raw = localStorage.getItem(key);
  return raw === null ? NaN : Number(raw);
};
const savedBgmVolume = readVolume("checkbeat-bgm-volume-v1");
const savedSfxVolume = readVolume("checkbeat-sfx-volume-v1");
const initialVolume = Number.isFinite(legacyVolume) ? legacyVolume : 100;
export const audio = {
  ctx: null,
  master: null,
  bgm: null,
  sfx: null,
  timer: null,
  step: 0,
  // The picked song: "" is the built-in tune, the rest are assets/bgm/<name>.mp3.
  song: "",
  buffer: null,
  source: null,
  previewUntil: 0,
  // The UI remains 0–100%, while 100% deliberately maps to 500% internal gain.
  bgmVolume: Number.isFinite(savedBgmVolume) ? Math.max(0, Math.min(5, savedBgmVolume * 0.05)) : initialVolume * 0.05,
  sfxVolume: Number.isFinite(savedSfxVolume) ? Math.max(0, Math.min(5, savedSfxVolume * 0.05)) : initialVolume * 0.05,
};

export function audioReady() {
  if (!window.AudioContext && !window.webkitAudioContext) return null;
  if (!audio.ctx) {
    audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    audio.master = audio.ctx.createGain();
    audio.bgm = audio.ctx.createGain();
    audio.sfx = audio.ctx.createGain();
    const limiter = audio.ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.16;
    audio.master.gain.value = 1;
    audio.bgm.gain.value = audio.bgmVolume;
    audio.sfx.gain.value = audio.sfxVolume;
    audio.bgm.connect(audio.master);
    audio.sfx.connect(audio.master);
    audio.master.connect(limiter).connect(audio.ctx.destination);
  }
  if (audio.ctx.state === "suspended") audio.ctx.resume();
  return audio.ctx;
}

export function tone(freq, duration, type = "sine", volume = 0.2, slide = 1, bus = "sfx") {
  const ctx = audioReady();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(audio[bus]);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function noise(duration = 0.08, volume = 0.08, bus = "sfx") {
  const ctx = audioReady();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain).connect(audio[bus]);
  source.start();
}
