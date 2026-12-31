import { engines } from "./engines.js";
import { renderGame } from "./game-view.js";
import { room, send } from "./room.js";

// What the team ranking shows; it travels with every snapshot, so either device can finish the job.
export const ranking = { ticket: null, names: [null, null], ranked: false, rankText: "" };

export function resetRanking() {
  Object.assign(ranking, { ticket: null, names: [null, null], ranked: false, rankText: "" });
}

let sentReplays = [false, false];

export function markReplaysSent(sent) {
  sentReplays = sent;
}

export function packet() {
  const { session, runId, epoch, paused, speed } = room;
  if (!session) return room.remote;
  const flow = structuredClone(session.flow());
  return {
    runId,
    epoch,
    ...ranking,
    flow,
    game: engines[0].snapshot(),
    paused,
    speed,
    ...(flow.phase === "over" ? { replays: room.replays } : {}),
  };
}

// The last moves before a death are large, so they are sent once instead of with every snapshot.
function sendReplays() {
  room.session.replays().forEach((record, slot) => {
    if (Boolean(record) === sentReplays[slot]) return;
    room.replays[slot] = record || null;
    sentReplays[slot] = Boolean(record);
    if (record && !room.localDev) send("death-replay", { slot, record });
  });
}

// Authority only: shows the new state here and sends it to the partner.
export function publish() {
  if (!room.session) return;
  sendReplays();
  room.remote = packet();
  renderGame();
  if (!room.localDev) send("state", { snapshot: room.remote });
}
