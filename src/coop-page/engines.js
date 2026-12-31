import { submitInput } from "./commands.js";
import { $ } from "./dom.js";
import { room } from "./room.js";

// The board is the solo page in a frame. Its window.CoopGame (src/coop/runtime.js) plays the rules.
// The second frame is only shown in the local test, which has both players on one screen.
export const frames = [$("#coopFrame0"), $("#coopFrame1")];
export const engines = [];

function whenLoaded(frame) {
  return new Promise((resolve) => {
    const check = () => {
      const { CoopGame } = frame.contentWindow;
      if (CoopGame) resolve(CoopGame);
    };
    frame.addEventListener("load", check);
    check(); // a cached frame may be ready before this module runs
  });
}

const loading = frames.map(async (frame, i) => {
  engines[i] = await whenLoaded(frame);
  engines[i].onInput = (event) => submitInput({ ...event, slot: room.localDev ? i : room.slot });
});
export const enginesReady = () => Promise.all(loading);

export function suspendEngines() {
  for (const engine of engines) if (engine) engine.suspended = true;
}

let replayEngine = null;
let replayLoading = null;

export function openReplayEngine() {
  replayLoading ??= (async () => {
    const frame = $("#replayFrame");
    const loaded = whenLoaded(frame);
    frame.src = "index.html?coop=1";
    replayEngine = await loaded;
    return replayEngine;
  })();
  return replayLoading;
}

export function suspendReplay() {
  if (replayEngine) replayEngine.suspended = true;
}

// A frame does not know about notches, so tell its HUD how far to stay in.
function passSafeSides() {
  const style = getComputedStyle($(".stage"));
  for (const frame of frames)
    for (const side of ["left", "right"])
      frame.contentDocument?.documentElement?.style.setProperty(
        `--safe-${side}`,
        style.getPropertyValue(`scroll-padding-${side}`),
      );
}

export function initEngines() {
  addEventListener("resize", passSafeSides);
  enginesReady().then(passSafeSides);
}
