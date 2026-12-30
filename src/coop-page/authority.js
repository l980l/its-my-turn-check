import { resetReviews } from "./death-review.js";
import { $ } from "./dom.js";
import { engines } from "./engines.js";
import { markReplaysSent, publish, ranking, resetRanking } from "./publish.js";
import { cameras, room } from "./room.js";
import { create as createSession } from "./session.js";
import { requestTicket } from "./team-ranking.js";

export function startAuthority(pieces) {
  Object.assign(room, { remote: null, runId: crypto.randomUUID(), submittedKey: "" });
  cameras.forEach((camera) => camera.reset());
  resetReviews();
  markReplaysSent([false, false]);
  resetRanking();
  if (!room.localDev) requestTicket();
  $("#pickScreen").hidden = true;
  room.session = createSession(engines[0], publish);
  room.session.start(pieces);
  engines[0].audio();
  publish();
}

// The guest becomes the authority from the last state it received and plays
// the absent player with AUTO until someone rejoins with the room code.
export function takeOver() {
  const { remote } = room;
  if (room.host || !remote || remote.flow.phase === "over") return;
  Object.assign(room, { host: true, epoch: (remote.epoch || 0) + 1, peer: null, peerAway: true, submittedKey: "" });
  Object.assign(ranking, {
    ticket: remote.ticket || null,
    names: remote.names || [null, null],
    ranked: Boolean(remote.ranked),
    rankText: remote.rankText || "",
  });
  markReplaysSent([false, false]);
  room.session = createSession(engines[0], publish);
  room.session.resume(remote.flow, room.replays);
  if (!ranking.ticket || ranking.ticket.failed) requestTicket();
  markReplaysSent(room.replays.map(Boolean));
  publish();
}
