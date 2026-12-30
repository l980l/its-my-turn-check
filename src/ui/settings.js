import { audio } from "../audio/engine.js";
import { SONGS, startBgm, stopSong } from "../audio/music.js";
import { EVENTS, emit } from "../core/events.js";
import { state } from "../core/state.js";
import { I18n } from "../core/text.js";
import { ui } from "./dom.js";
import { askQuit } from "./menu.js";

function setBusVolume(bus, value) {
  const slider = Math.max(0, Math.min(100, value));
  audio[`${bus}Volume`] = slider * 0.05;
  localStorage.setItem(`checkbeat-${bus}-volume-v1`, Math.round(slider));
  ui[`${bus}VolumeRange`].value = Math.round(slider);
  ui[`${bus}VolumeValue`].textContent = `${Math.round(slider)}%`;
  if (audio[bus]) audio[bus].gain.setTargetAtTime(audio[`${bus}Volume`], audio.ctx.currentTime, 0.025);
}

function setSong(song) {
  audio.song = SONGS.includes(song) ? song : "";
  localStorage.setItem("its-my-turn-bgm-v1", audio.song);
  ui.bgmSelect.value = audio.song;
  stopSong();
  audio.buffer = null;
  audio.failed = false;
  audio.step = 0;
}

// Outside a run nothing is playing, so a picked song is heard for a few seconds.
function pickSong(song) {
  setSong(song);
  if (!state.running) audio.previewUntil = performance.now() + 8000;
  startBgm();
}

function setOffscreenIndicators(enabled) {
  state.showOffscreenIndicators = enabled;
  localStorage.setItem("its-my-turn-offscreen-indicators-v1", enabled ? "1" : "0");
  ui.offscreenIndicatorToggle.checked = enabled;
}

function syncUiScaleSelect() {
  if (!ui.uiScaleSelect || !window.UiScale) return;
  ui.uiScaleSelect.value = window.UiScale.mode();
  ui.uiScaleSelect.options[0].textContent = `AUTO (${Math.round(window.UiScale.compute("auto", innerWidth, innerHeight) * 100)}%)`;
}

// Red dashed lines for the routes enemies just took. The death rewind always shows them.
function setEnemyTrail(enabled) {
  state.showEnemyTrail = enabled;
  localStorage.setItem("its-my-turn-enemy-trail-v1", enabled ? "1" : "0");
  ui.enemyTrailToggle.checked = enabled;
}

function toggleSettings() {
  ui.soundPanel.classList.toggle("hidden");
  ui.langSelect.disabled = state.running; // the page reloads, which would end the run
  askQuit(false);
  emit(EVENTS.settingsToggled);
}

export function initSettings() {
  setSong(localStorage.getItem("its-my-turn-bgm-v1"));
  setBusVolume("bgm", Math.round(audio.bgmVolume / 0.05));
  setBusVolume("sfx", Math.round(audio.sfxVolume / 0.05));
  setOffscreenIndicators(localStorage.getItem("its-my-turn-offscreen-indicators-v1") !== "0");
  setEnemyTrail(localStorage.getItem("its-my-turn-enemy-trail-v1") !== "0");
  ui.soundToggle.addEventListener("click", toggleSettings);
  ui.bgmSelect.addEventListener("change", (e) => pickSong(e.target.value));
  ui.bgmVolumeRange.addEventListener("input", (e) => setBusVolume("bgm", Number(e.target.value)));
  ui.sfxVolumeRange.addEventListener("input", (e) => setBusVolume("sfx", Number(e.target.value)));
  ui.offscreenIndicatorToggle.addEventListener("change", (e) => setOffscreenIndicators(e.target.checked));
  ui.enemyTrailToggle.addEventListener("change", (e) => setEnemyTrail(e.target.checked));
  ui.langSelect.value = I18n.lang;
  ui.langSelect.addEventListener("change", (e) => I18n.set(e.target.value));
  if (ui.uiScaleSelect) {
    syncUiScaleSelect();
    ui.uiScaleSelect.addEventListener("change", (e) => window.UiScale?.set(e.target.value));
    addEventListener("resize", syncUiScaleSelect);
  }
}
