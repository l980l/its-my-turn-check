import { EVENTS, emit, on } from "../core/events.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { xpNeed } from "../rules/progress.js";
import { openUpgrade } from "../rules/rewards.js";
import { announce } from "../rules/status.js";
import { runEnemyTurn } from "../rules/turns.js";
import { $, ui } from "../ui/dom.js";
import { closeDevPick, openDevPick } from "./dev-pick.js";

const SPEEDS = [1, 2, 4, 8, 16];
const TAPS_TO_TOGGLE = 5;

export function devXp() {
  if (!state.running || ["upgrade", "devpick"].includes(state.phase)) return;
  state.player.xp = xpNeed();
  emit(EVENTS.statsChanged);
  openUpgrade();
}

function devPawn() {
  if (!state.running || state.phase === "devpick") return;
  const { x, y } = state.moves[0] || { x: state.player.x + 1, y: state.player.y };
  state.enemies.push({ x, y, type: "pawn", face: { x: 0, y: 1 }, hp: 1, maxHp: 1 });
  announce(T("DEV: 인접한 폰을 생성했습니다.", "DEV: Spawned a pawn next to you."));
}

export function devBeat() {
  // No beats once the player is down: during the rewind a beat would kill them again.
  if (!state.running || ["upgrade", "dead", "rewind", "devpick"].includes(state.phase)) return;
  state.phase = "enemy";
  runEnemyTurn();
}

function showSpeed() {
  ui.devSpeed.textContent = `[4] SPEED ×${state.devSpeed}`;
}

function devSpeed() {
  if (state.phase === "devpick") return;
  state.devSpeed = SPEEDS[(SPEEDS.indexOf(state.devSpeed) + 1) % SPEEDS.length];
  showSpeed();
  announce(T("DEV: 게임 속도 ×", "DEV: Game speed ×") + state.devSpeed);
}

function showAuto() {
  ui.devAuto.textContent = `[8] AUTO ${state.autoPlay ? "ON" : "OFF"}`;
}

function devAuto() {
  if (!state.running || ["upgrade", "dead", "devpick"].includes(state.phase)) return;
  state.autoPlay = !state.autoPlay;
  state.autoElapsed = 0;
  showAuto();
  announce(
    state.autoPlay
      ? T("DEV: 자동 플레이를 시작합니다.", "DEV: Auto-play on.")
      : T("DEV: 자동 플레이를 멈췄습니다.", "DEV: Auto-play off."),
  );
}

function showPlayTime() {
  const minute = Math.floor(state.elapsedPlaySeconds / 60);
  ui.devTime.textContent = T(`+5분 (${minute}분)`, `+5 min (${minute} min)`);
}

function devTime() {
  if (!state.running || !["player", "enemy"].includes(state.phase)) return;
  state.elapsedPlaySeconds += 300;
  showPlayTime();
}

function toggleDevTools() {
  if (state.dev) ui.devBar.classList.toggle("hidden");
}

// In a DEV run, tapping ⚙ five times within a second shows or hides the DEV tools
// and closes the settings panel those taps opened and closed.
let settingsTaps = [];

function countSettingsTap() {
  if (!state.dev || !state.running) return;
  const now = performance.now();
  settingsTaps = [...settingsTaps.filter((time) => now - time < 1000), now];
  if (settingsTaps.length < TAPS_TO_TOGGLE) return;
  settingsTaps = [];
  ui.soundPanel.classList.add("hidden");
  toggleDevTools();
}

// DEV tools start hidden even in DEV mode; ⚙ ×5 (or D) shows them.
function resetDevTools() {
  ui.devBar.classList.add("hidden");
  showSpeed();
  showAuto();
  showPlayTime();
}

const BUTTONS = {
  "#devXp": devXp,
  "#devPawn": devPawn,
  "#devBeat": devBeat,
  "#devSpeed": devSpeed,
  "#devPiece": () => openDevPick("piece"),
  "#devTrait": () => openDevPick("trait"),
  "#devBoss": () => openDevPick("boss"),
  "#devAuto": devAuto,
  "#devMaster": () => openDevPick("master"),
  "#devEnemy": () => openDevPick("enemy"),
  "#devTime": devTime,
  "#devPickClose": closeDevPick,
};
const KEYS = {
  1: devXp,
  2: devPawn,
  3: devBeat,
  4: devSpeed,
  5: BUTTONS["#devPiece"],
  6: BUTTONS["#devTrait"],
  7: BUTTONS["#devBoss"],
  8: devAuto,
  9: BUTTONS["#devMaster"],
  d: toggleDevTools,
};

export function initDevTools() {
  on(EVENTS.runReset, resetDevTools);
  on(EVENTS.playMinuteChanged, showPlayTime);
  on(EVENTS.settingsToggled, countSettingsTap);
  for (const [selector, action] of Object.entries(BUTTONS)) $(selector).addEventListener("click", () => action());
  document.addEventListener("keydown", (e) => {
    if (state.dev) KEYS[e.key.toLowerCase()]?.();
  });
}
