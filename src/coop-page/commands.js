import { room, send } from "./room.js";

// What a player did on the board. The authority carries it out; the other device asks for it.
export function submitInput(event, fromPeer = false) {
  const { host, session, remote } = room;
  if (!remote) return;
  const slot = room.localDev || fromPeer ? event.slot : room.slot;
  if (!host) {
    send("intent", { event: { ...event, slot }, roundId: remote.flow.roundId });
    return;
  }
  if (!session) return;
  if (event.type === "move") session.move(slot, event.move, session.flow().roundId);
  else if (event.type === "hint") session.hint(slot, event.move, session.flow().roundId);
  else if (event.type === "recommend") session.recommend(slot, event.index);
  else session.choose(slot, event.index, event.type);
}
