import { EVENTS, emit } from "../core/events.js";
import { state } from "../core/state.js";

// Kills in a row without giving the turn away.
export function growChain(kills) {
  if (!kills) return;
  const from = state.chain;
  state.chain += kills;
  emit(EVENTS.chainGrew, { chain: state.chain, from });
}

export function endChain() {
  state.chain = 0;
  state.displayChain = 0;
  emit(EVENTS.chainEnded);
}
