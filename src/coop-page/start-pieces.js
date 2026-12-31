import { START_PIECES } from "../core/pieces.js";

const STORAGE_KEY = "its-my-turn-start-piece";

const choiceOf = (piece) => START_PIECES.find((choice) => choice.piece === piece);
export const pieceName = (piece) => choiceOf(piece)?.name || "";
export const validPiece = (piece) => (choiceOf(piece) ? piece : null);

export const savedPiece = () => validPiece(localStorage.getItem(STORAGE_KEY)) || "queen";

export function savePiece(piece) {
  try {
    localStorage.setItem(STORAGE_KEY, piece);
  } catch (_) {}
}

// The team score uses the mean of both players' multipliers.
// Runs started without chosen pieces (pawn promotion) keep the raw score.
export function teamMultiplier({ world, players }) {
  if (world.startPiece !== "coop") return 1;
  const [first, second] = [0, 1].map((slot) => choiceOf(players[slot]?.piece)?.multiplier || 1);
  return (first + second) / 2;
}

export const finalScore = (game) => Math.round(game.world.score * teamMultiplier(game));
