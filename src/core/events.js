// The rules say what happened, and the screen, the sound and the tools each decide what to do about it.
// Listeners run at once and in the order they were added, so an event is a call whose receiver the sender
// does not know.
export const EVENTS = Object.freeze({
  sound: "sound", // { kind, chain }
  status: "status", // { phase, beat, hint }: only the lines that change
  statsChanged: "statsChanged", // XP, level, score or traits
  chainGrew: "chainGrew", // { chain, from }
  chainEnded: "chainEnded",
  traitsFired: "traitsFired", // { ids, chain }
  growthNoticed: "growthNoticed", // a mastery or a synergy is waiting in state.growthNotices
  rewardOpened: "rewardOpened",
  rewardChanged: "rewardChanged", // the same window with other cards
  rewardClosed: "rewardClosed",
  riskOffered: "riskOffered",
  riskClosed: "riskClosed",
  runReset: "runReset",
  playMinuteChanged: "playMinuteChanged",
  settingsToggled: "settingsToggled",
});

const listeners = new Map(Object.keys(EVENTS).map((type) => [type, []]));

function listenersOf(type) {
  const found = listeners.get(type);
  if (!found) throw new Error(`Unknown event: ${type}`);
  return found;
}

export function on(type, listener) {
  listenersOf(type).push(listener);
}

export function emit(type, detail = {}) {
  for (const listener of listenersOf(type)) listener(detail);
}
