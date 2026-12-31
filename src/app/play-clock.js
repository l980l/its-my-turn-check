import { EVENTS, emit } from "../core/events.js";
import { party } from "../core/party.js";
import { state } from "../core/state.js";

// Enemy traits scale with the time spent playing: menus, windows and a hidden tab do not count.
export function advanceDifficultyClock(now = performance.now()) {
  const active =
    state.running && !document.hidden && !party.session?.paused && ["player", "enemy"].includes(state.phase);
  if (active && state.difficultyClockActive && Number.isFinite(now) && now >= state.difficultyClockAt)
    state.elapsedPlaySeconds += (now - state.difficultyClockAt) / 1000;
  state.difficultyClockAt = now;
  state.difficultyClockActive = active;
  const minute = Math.floor(state.elapsedPlaySeconds / 60);
  if (minute === state.difficultyMinute) return;
  state.difficultyMinute = minute;
  emit(EVENTS.playMinuteChanged);
}

export function initPlayClock() {
  document.addEventListener("visibilitychange", () => advanceDifficultyClock());
}
