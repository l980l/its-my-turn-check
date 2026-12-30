import { party } from "../core/party.js";
import { createCoopRuntime } from "./runtime.js";

// coop.html shows this page in a frame with ?coop=1 and plays through window.CoopGame.
export function initCoop() {
  if (!window.location?.search.includes("coop=1")) return;
  party.session = createCoopRuntime();
  window.CoopGame = party.session;
}
