import { COMBO_COLORS } from "../core/palette.js";
import { state } from "../core/state.js";
import { ui } from "./dom.js";

const FULL_CHAIN = 7;

// `glow` is left alone when it is not given.
function fillMeter(percent, color, glow) {
  ui.meter.style.width = `${percent}%`;
  if (color) ui.meter.style.background = color;
  if (glow) ui.meter.style.boxShadow = `0 0 15px ${glow}`;
}

const countDown = (left, total) => fillMeter(Math.max(0, left / total) * 100, "#ff315d");

// What the bar means in each phase; in the others it is simply full.
const METERS = {
  enemy() {
    fillMeter(Math.min(1, state.elapsed / state.beat) * 100, "#f45cf4", "#f45cf4");
    ui.beat.textContent = `${Math.max(0, state.beat - state.elapsed).toFixed(1)}s`;
  },
  player() {
    const { displayChain } = state;
    const color = displayChain ? COMBO_COLORS[(displayChain - 1) % COMBO_COLORS.length] : "#53f0e4";
    fillMeter(Math.min(100, displayChain * (100 / FULL_CHAIN)), color, color);
  },
  captured: () => countDown(state.captureTimer, 0.34),
  dead: () => countDown(state.death, 0.55),
  rewind: () => fillMeter(100, "#ff5577", "#ff5577"),
};

export function renderBeatMeter(phase) {
  if (METERS[phase]) METERS[phase]();
  else fillMeter(100);
}
