import { party } from "../core/party.js";
import { state } from "../core/state.js";
import { view } from "../core/viewport.js";
import { drawScene } from "../render/scene.js";
import { autoMove } from "../rules/auto-play.js";
import { advanceEffects, advanceParticles } from "../rules/effects.js";
import { chooseUpgrade } from "../rules/rewards.js";
import { startDeath } from "../rules/run.js";
import { resolveRisk, runEnemyTurn } from "../rules/turns.js";
import { renderBeatMeter } from "../ui/beat-meter.js";
import { updateEnemyTraitTip } from "../ui/board-tooltip.js";
import { ui } from "../ui/dom.js";
import { advanceGrowthNotice, renderStatusChips } from "../ui/hud.js";
import { beginDeathRewind } from "../ui/rewind-controls.js";
import { advanceDifficultyClock } from "./play-clock.js";

const AUTO_MOVE_DELAY = 0.28;
const AUTO_PICK_DELAY = 0.55;
// 4 ms less than the frame keeps the rhythm even.
const frameTime = (rate) => 1000 / rate - 4;

let lastFrameAt = 0;
let cameraResting = false;

// How long the last drawing may stay, in ms. While nothing moves only slow pulses change,
// so the board does not need the screen's full rate.
function frameGap() {
  if (!state.running) return ui.start.classList.contains("hidden") ? 0 : 500; // the key art covers the board
  if (!cameraResting || state.autoPlay || state.particles.length || state.effects.length || state.flash > 0) return 0;
  if (["player", "rewind"].includes(state.phase)) return frameTime(30);
  return ["upgrade", "risk"].includes(state.phase) ? frameTime(15) : 0; // behind a window
}

function followPlayer(dt) {
  const target = (party.session && party.session.roster[party.session.focus]) || state.player;
  const watched = `${target.x},${target.y}`;
  if (watched !== view.peekedFrom) {
    view.peekedFrom = watched;
    view.peek = { x: 0, y: 0 };
  }
  // The last fraction of a pixel is skipped, so the camera comes to rest and the board can be reused.
  const glide = (from, to) => (Math.abs(to - from) < 0.002 ? to : from + (to - from) * Math.min(1, dt * 8));
  const { x, y } = state.camera;
  state.camera.x = glide(x, target.x + view.peek.x);
  state.camera.y = glide(y, target.y + view.peek.y);
  cameraResting = state.camera.x === x && state.camera.y === y;
}

// AUTO acts after a short pause, so a person can follow it.
function autoAfter(dt, delay, act, ready = () => true) {
  if (!state.autoPlay) return;
  state.autoElapsed += dt;
  if (state.autoElapsed < delay || !ready()) return;
  state.autoElapsed = 0;
  act();
}

const cardsReady = () => performance.now() >= (state.upgradeLock || 0) && state.upgradeDescriptionIndex == null;

// What time does in each phase. A phase that is missing here waits for the player.
const PHASES = {
  enemy(dt) {
    state.elapsed += dt;
    renderBeatMeter("enemy");
    if (state.elapsed >= state.beat && !party.session) runEnemyTurn();
  },
  player(dt) {
    renderBeatMeter("player");
    autoAfter(dt, AUTO_MOVE_DELAY, autoMove);
  },
  captured(dt) {
    state.captureTimer -= dt;
    renderBeatMeter("captured");
    if (state.captureTimer <= 0) startDeath();
  },
  dead(dt) {
    state.death -= dt;
    renderBeatMeter("dead");
    if (state.death <= 0) beginDeathRewind();
  },
  upgrade(dt) {
    if (!state.autoPlay) renderBeatMeter();
    const pickAny = () => chooseUpgrade(Math.floor(Math.random() * state.upgradeOptions.length));
    autoAfter(dt, AUTO_PICK_DELAY, pickAny, cardsReady);
  },
  risk(dt) {
    if (!state.autoPlay) renderBeatMeter();
    autoAfter(dt, AUTO_PICK_DELAY, () => resolveRisk(Math.random() < 0.5));
  },
};

function advanceRun(dt) {
  advanceGrowthNotice(dt);
  followPlayer(dt);
  state.flash = Math.max(0, state.flash - dt * 1.8);
  advanceParticles(dt);
  advanceEffects(dt);
  if (PHASES[state.phase]) PHASES[state.phase](dt);
  else renderBeatMeter(state.phase);
}

function advanceFrame(now) {
  advanceDifficultyClock(now);
  const dt = Math.min(0.05, (now - lastFrameAt) / 1000 || 0) * state.devSpeed;
  renderStatusChips();
  if (state.running) advanceRun(dt);
  if (now - state.lastDraw >= frameGap()) {
    drawScene();
    state.lastDraw = now;
  }
  updateEnemyTraitTip();
}

export function tick(now) {
  if (party.session?.replaying && !party.session.suspended) drawScene();
  else if (!party.session?.suspended) advanceFrame(now);
  lastFrameAt = now;
  requestAnimationFrame(tick);
}
