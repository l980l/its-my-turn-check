import { submitInput } from "./commands.js";
import { engines } from "./engines.js";
import { isAway, room } from "./room.js";

// AUTO thinks for a solo-like 0.28s so the turn stays readable.
const THINK_MS = 280;
let votedKey = "";

function isAutomatic(slot) {
  if (room.localDev) return room.autos[slot];
  return (room.auto && slot === room.slot) || isAway(slot);
}

// An away partner's AUTO input keeps its slot: submitInput() would otherwise claim it for this player.
const submitFor = (slot, event) => submitInput({ ...event, slot }, isAway(slot));

const PHASES = {
  planning(flow, immediate) {
    // The turn began at deadline - duration; an untimed turn has duration 0.
    const waited = Date.now() - (flow.deadline - flow.duration);
    if (!immediate && waited < THINK_MS / room.speed) return;
    for (const slot of flow.eligible) {
      const key = `${flow.roundId}:${slot}`;
      if (!isAutomatic(slot) || flow.actions[slot] || (!room.host && room.submittedKey === key)) continue;
      const move = engines[0].auto(slot);
      if (!move) continue;
      room.submittedKey = key;
      submitFor(slot, { type: "move", move });
    }
  },
  // AUTO and an away partner each cast a decline vote once.
  risk({ roundId, voters = [], votes = {} }) {
    for (const slot of voters) {
      const key = `risk${roundId}:${slot}`;
      if (slot in votes || votedKey === key || !isAutomatic(slot)) continue;
      votedKey = key;
      submitFor(slot, { type: "risk", index: false });
    }
  },
  upgrade({ actor }) {
    if (isAutomatic(actor) && engines[0].choiceReady()) submitFor(actor, { type: "upgrade", index: 0 });
  },
};

export function runAutopilot(immediate = false) {
  if (room.paused || !room.remote) return;
  const { flow } = room.remote;
  PHASES[flow.phase]?.(flow, immediate);
}
