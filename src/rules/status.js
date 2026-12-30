import { EVENTS, emit } from "../core/events.js";

// The two short lines beside the beat meter.
export const STATUS = Object.freeze({
  yourMove: { phase: "YOUR MOVE", beat: "MOVE NOW" },
  enemyBeat: { phase: "ENEMY BEAT", beat: "CHARGING" },
  noMove: { phase: "ENEMY TURN", beat: "NO MOVE" },
  captured: { phase: "CHECKMATE", beat: "CAPTURED" },
  bossStrike: { phase: "CHECKMATE", beat: "BOSS STRIKE" },
  judgement: { phase: "CHECKMATE", beat: "JUDGEMENT" },
  rewind: { phase: "LAST 5 MOVES", beat: "REWIND" },
});

// Shows a hint, and the two lines too when `status` is one of STATUS.
export const announce = (hint, status = {}) => emit(EVENTS.status, { ...status, hint });
