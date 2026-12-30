import { createCamera } from "./session.js";

// One device runs the game (the host, or the guest after it took over) and owns `session`;
// the other shows `remote`, the last snapshot it received.
export const room = {
  me: crypto.randomUUID(),
  channel: null,
  // Raised whenever the room changes: answers that arrive for an older generation are ignored.
  generation: 0,
  host: false,
  localDev: false,
  slot: 0,
  code: "",
  peer: null,
  peerAway: false,
  lastHeard: 0,
  rtt: null,
  session: null,
  remote: null,
  runId: null,
  // Host handoff: each authority change raises the epoch; a device that hears a newer epoch follows it.
  epoch: 0,
  submittedKey: "",
  replays: [null, null],
  // What the developer tools change.
  auto: false,
  autos: [true, true],
  speed: 1,
  paused: false,
  controlled: 0,
  devShown: false,
};

export const cameras = [0, 1].map((slot) => createCamera(slot));
// What each camera last answered: where it looks and whether it can switch.
export const cameraViews = [];

// The player this screen belongs to.
export const viewer = () => (room.localDev ? room.controlled : room.slot);
export const partnerSlot = () => 1 - room.slot;
// The partner is gone and AUTO plays for them.
export const isAway = (slot) => room.host && room.peerAway && !room.localDev && slot === partnerSlot();

export function clearRoom() {
  Object.assign(room, {
    localDev: false,
    peer: null,
    peerAway: false,
    rtt: null,
    session: null,
    remote: null,
    runId: null,
    epoch: 0,
    auto: false,
    speed: 1,
    paused: false,
    devShown: false,
  });
  cameras.forEach((camera) => camera.reset());
}

export function send(event, payload = {}) {
  const { me, runId, epoch } = room;
  return room.channel?.send({ type: "broadcast", event, payload: { ...payload, from: me, runId, epoch } });
}

export function sendGoodbye() {
  if (room.channel && !room.localDev) send(room.host ? "host-left" : "guest-left");
}
