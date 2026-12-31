import { T } from "../core/text.js";
import { SUPABASE_KEY, SUPABASE_URL } from "../net/supabase.js";
import { takeOver } from "./authority.js";
import { clearChat, receiveChat } from "./chat.js";
import { submitInput } from "./commands.js";
import { resetReviews, updateDeaths } from "./death-review.js";
import { $ } from "./dom.js";
import { engines, suspendEngines } from "./engines.js";
import { renderGame } from "./game-view.js";
import {
  invitePartner,
  receivePartnerPick,
  receivePicks,
  resetPartnerPick,
  startPicking,
  waitingText,
} from "./picks.js";
import { packet, ranking } from "./publish.js";
import { clearRoom, partnerSlot, room, send, sendGoodbye } from "./room.js";
import { enterGame, lobby, lobbyStatus, showBothBoards, showScreen } from "./screens.js";
import { setName, tryRank } from "./team-ranking.js";
import { updateTools } from "./tools-view.js";

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const JOIN_TIMEOUT = 6000;
// Silence longer than PEER_TIMEOUT counts as leaving.
const PEER_TIMEOUT = 5000;
const BEAT_MS = 1000;
const QUIET_MS = 2500;
const NAME_MAX = 18;

let client;
let joinTimer;
let lastBeat = 0;
// Ping rides on the beats both sides already send: no extra messages, only a
// few bytes. A beat carries its send time and echoes the partner's last one
// with how long it was held, so the round trip needs no shared clock.
let peerBeat = 0;
let peerBeatAt = 0;

function heardFrom(peer) {
  Object.assign(room, { peer, peerAway: false, lastHeard: Date.now() });
}

const isPartner = ({ from }) => from === room.peer;
const isPartnerInRun = (payload) => isPartner(payload) && payload.runId === room.runId;

function welcome(peer) {
  heardFrom(peer);
  send("welcome", { to: peer, slot: partnerSlot(), snapshot: packet() });
}

function partnerGone() {
  Object.assign(room, { peer: null, peerAway: true });
  if (!room.session) resetPartnerPick();
  // A partner who leaves after the run no longer holds up the ranking entry.
  else if (ranking.names[room.slot] && !ranking.ranked) tryRank();
}

function measurePing({ t, echo, held }, now) {
  if (Number.isFinite(t)) {
    peerBeat = t;
    peerBeatAt = now;
  }
  if (!(echo > 0) || !Number.isFinite(held)) return;
  const sample = Math.max(0, now - echo - held);
  room.rtt = room.rtt == null ? sample : Math.round(room.rtt * 0.7 + sample * 0.3);
}

function isOutdated({ epoch, snapshot }) {
  const { remote } = room;
  if (!remote) return false;
  if ((epoch || 0) < (remote.epoch || 0)) return true;
  return epoch === remote.epoch && snapshot.flow.revision < remote.flow.revision;
}

// What each broadcast does. Both devices hear all of them, so every handler first checks who it is for.
const HANDLERS = {
  hello({ from }) {
    if (!room.host || room.peer) return;
    if (room.session) welcome(from);
    else {
      heardFrom(from);
      invitePartner();
    }
  },
  room({ to, from, slot = 1, picks }) {
    if (room.host || to !== room.me || room.remote) return;
    Object.assign(room, { peer: from, slot });
    clearTimeout(joinTimer);
    receivePicks(picks, true);
  },
  picks(payload) {
    if (!room.host && isPartner(payload) && !room.remote) receivePicks(payload.picks);
  },
  pick(payload) {
    if (room.host && isPartner(payload) && !room.session) receivePartnerPick(payload);
  },
  beat(payload) {
    if (isPartner(payload)) {
      room.lastHeard = Date.now();
      measurePing(payload, room.lastHeard);
    }
    // A player of this run reappears (e.g. the old host after the takeover): seat it again.
    else if (room.host && !room.peer && room.session && payload.runId === room.runId) welcome(payload.from);
  },
  welcome({ to, from, runId, epoch = 0, slot = 1, snapshot }) {
    if (to !== room.me) return;
    // A host that comes back after the guest took over follows the newer authority.
    if (room.host) {
      if (!room.session || epoch <= room.epoch) return;
      Object.assign(room, { host: false, session: null, submittedKey: "" });
    }
    heardFrom(from);
    Object.assign(room, { runId, epoch, slot, remote: snapshot });
    clearTimeout(joinTimer);
    $("#pickScreen").hidden = true;
    renderGame();
    engines[0].audio();
  },
  state(payload) {
    if (room.host || !isPartnerInRun(payload)) return;
    room.lastHeard = Date.now();
    if (isOutdated(payload)) return;
    room.remote = payload.snapshot;
    renderGame();
  },
  "death-replay": (payload) => {
    if (room.host || !isPartnerInRun(payload) || ![0, 1].includes(payload.slot)) return;
    room.replays[payload.slot] = payload.record;
    updateDeaths();
  },
  intent(payload) {
    if (!room.host || !isPartnerInRun(payload) || !room.session) return;
    room.lastHeard = Date.now();
    if (payload.roundId === room.session.flow().roundId) submitInput({ ...payload.event, slot: partnerSlot() }, true);
  },
  chat(payload) {
    if (isPartner(payload)) receiveChat(payload.text);
  },
  "rank-name": (payload) => {
    if (room.host && isPartnerInRun(payload)) setName(partnerSlot(), String(payload.name).slice(0, NAME_MAX));
  },
  "host-left": (payload) => {
    if (room.host || !isPartner(payload)) return;
    if (room.remote) takeOver();
    else closeRoom(T("방장이 나가서 방이 닫혔습니다.", "The host left, so the room closed."));
  },
  "guest-left": (payload) => {
    if (room.host && isPartner(payload)) partnerGone();
  },
};

// The host may subscribe a moment later, so say hello again until it answers.
function sayHello(started, token) {
  if (token !== room.generation || room.remote || room.peer) return;
  if (Date.now() - started >= JOIN_TIMEOUT) {
    closeRoom(T("방을 찾지 못했습니다. 코드를 확인해주세요.", "Room not found. Check the code."));
    return;
  }
  send("hello");
  joinTimer = setTimeout(sayHello, 1000, started, token);
}

export function closeChannel() {
  room.generation++;
  clearTimeout(joinTimer);
  room.channel?.unsubscribe();
  room.channel = null;
}

function closeRoom(message) {
  resetReviews();
  sendGoodbye();
  closeChannel();
  clearRoom();
  $("#pickScreen").hidden = true;
  suspendEngines();
  showBothBoards(false);
  updateTools();
  showScreen(lobby);
  lobbyStatus(message);
}

export const leaveRoom = () => closeRoom(T("방에서 나왔습니다.", "You left the room."));

export async function connect(code, asHost) {
  resetReviews();
  clearChat();
  closeChannel();
  clearRoom();
  const token = room.generation;
  Object.assign(room, { host: asHost, slot: asHost ? 0 : 1, lastHeard: Date.now() });
  peerBeat = 0;
  showBothBoards(false);
  client ??= window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);
  if (!client) {
    lobbyStatus(
      T("연결 모듈을 불러오지 못했습니다. 다시 시도해주세요.", "Couldn’t load the online module. Please try again."),
    );
    return;
  }
  await enterGame();
  if (token !== room.generation) return;
  room.code = code;
  $("#roomCode").textContent = code;
  $("#pickRoomCode").textContent = code;
  updateTools();
  $("#phaseText").textContent = "WAITING";
  startPicking();
  $("#actionHint").textContent = waitingText();
  room.channel = client.channel(`coop:${code}`, { config: { broadcast: { self: false } } });
  for (const [event, handle] of Object.entries(HANDLERS))
    room.channel.on("broadcast", { event }, ({ payload }) => {
      if (token === room.generation) handle(payload);
    });
  room.channel.subscribe((status) => {
    if (status === "SUBSCRIBED" && token === room.generation && !asHost) sayHello(Date.now(), token);
  });
}

export function openRoom() {
  const letters = Array.from({ length: 6 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]);
  connect(letters.join(""), true);
}

// Beats run from the moment both players are in the room, so a partner who
// vanishes while picking pieces is noticed too.
export function keepInTouch() {
  if (!room.channel || room.localDev || !(room.remote || room.peer)) return;
  const now = Date.now();
  if (now - lastBeat >= BEAT_MS) {
    lastBeat = now;
    send("beat", { t: now, echo: peerBeat, held: peerBeat ? now - peerBeatAt : 0 });
  }
  if (now - room.lastHeard <= PEER_TIMEOUT) return;
  if (room.host) {
    if (room.peer) partnerGone();
  } else if (room.remote) takeOver();
  // The host vanished before the run began: nothing to take over, so the room closes.
  else closeRoom(T("방장 연결이 끊겨 방이 닫혔습니다.", "The host disconnected, so the room closed."));
}

function connectionState() {
  const { peer, peerAway, lastHeard, rtt } = room;
  if (!peer || peerAway) return "lost";
  if (Date.now() - lastHeard > QUIET_MS) return "quiet";
  if (rtt == null) return "wait";
  if (rtt < 150) return "good";
  return rtt < 400 ? "slow" : "bad";
}

const STATE_TEXTS = {
  lost: T("연결 끊김", "Offline"),
  quiet: T("응답 없음", "No reply"),
  wait: T("측정 중", "Checking"),
};

// Connection badge for online rooms, in the room panel; the menu button carries its colour:
// the partner's ping, or why it is missing.
export function renderConnection() {
  const badge = $("#netStatus");
  const online = Boolean(
    room.channel && !room.localDev && room.remote && $("#coopApp").dataset.screen === "gameScreen",
  );
  badge.hidden = !online;
  if (!online) {
    delete $("#menuButton").dataset.state;
    return;
  }
  const state = connectionState();
  badge.dataset.state = state;
  $("#menuButton").dataset.state = state;
  badge.querySelector("span").textContent = STATE_TEXTS[state] || `${room.rtt}ms`;
  badge.title =
    state === "lost"
      ? T("동료 연결이 끊겨 AUTO가 대신 움직입니다", "Partner disconnected, AUTO is playing")
      : T("동료와의 왕복 지연 시간", "Round-trip delay to your partner");
}

export function initConnection() {
  for (const id of ["#leaveButton", "#pickLeave", "#backToLobby"]) $(id).addEventListener("click", leaveRoom);
  // Closing the tab or app tells the partner at once instead of waiting out PEER_TIMEOUT.
  addEventListener("pagehide", sendGoodbye);
}
