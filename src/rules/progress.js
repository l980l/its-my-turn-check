import { party } from "../core/party.js";
import { START_PIECES } from "../core/pieces.js";
import { state } from "../core/state.js";

export function scoreMultiplier() {
  return START_PIECES.find((option) => option.piece === state.startPiece)?.multiplier || 1;
}

// Co-op team progress pools both players' XP, so each level costs more.
export function xpNeed(rank = state.player.rank) {
  const scale = party.session?.balance.teamTraits ? party.session.balance.xpScale : 1;
  return Math.ceil((3 + rank * 2) * scale);
}

export function gainXp(amount) {
  const multiplier = state.player.piece === "king" ? 1.5 : 1;
  state.player.xp = Math.round((state.player.xp + amount * multiplier) * 2) / 2;
}

export function chainMultiplier(chain) {
  return 1 + Math.min(9, Math.max(0, chain - 1)) * 0.25;
}
