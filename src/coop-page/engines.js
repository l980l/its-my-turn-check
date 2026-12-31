import { submitInput } from "./commands.js";
import { $ } from "./dom.js";
import { room } from "./room.js";

// The board is the solo page in a frame. Its window.CoopGame (src/coop/runtime.js) plays the rules.
// The second frame is only used by the local test, which has both players on one screen, so it stays empty until then.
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

async function loadEngine(i) {
  engines[i] = await whenLoaded(frames[i]);
  engines[i].onInput = (event) => submitInput({ ...event, slot: room.localDev ? i : room.slot });
}

const firstLoading = loadEngine(0);
export const enginesReady = () => firstLoading;

let secondLoading = null;

export function openSecondEngine() {
  secondLoading ??= (() => {
    const loading = loadEngine(1).then(passSafeSides);
    if (!frames[1].contentWindow.CoopGame) frames[1].src = "index.html?coop=1";
    return loading;
  })();
  return secondLoading;
}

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
