import { T } from "../core/text.js";
import { $ } from "./dom.js";
import { partnerSlot, room, send } from "./room.js";

// Free-text room chat over the broadcast channel; the last three lines show.
const CHAT_MAX = 60;
const CHAT_LINES = 3;
const CHAT_WINDOW = 10000;

// At most `limit` messages per window; returns the wait in ms, 0 when this one may pass.
function chatGate(limit) {
  let times = [];
  return () => {
    const now = performance.now();
    times = times.filter((time) => now - time < CHAT_WINDOW);
    if (times.length >= limit) return times[0] + CHAT_WINDOW - now;
    times.push(now);
    return 0;
  };
}

// The receiver limits too, since a partner can edit its own client. It allows a few more,
// because a slow connection can deliver messages in a bunch.
const sendGate = chatGate(5);
const receiveGate = chatGate(8);

let lines = [];
let noteTimer;

function noteWait(ms) {
  clearTimeout(noteTimer);
  $("#chatNote").textContent = ms ? T("잠시 후 다시 보내주세요.", "Wait a moment, then send again.") : "";
  if (ms) noteTimer = setTimeout(noteWait, ms, 0);
}

function chatLine({ who, text, mine }) {
  const line = document.createElement("li");
  const name = document.createElement("b");
  name.textContent = who;
  line.append(name, text);
  line.classList.toggle("mine", mine);
  return line;
}

function showLines(next) {
  lines = next.slice(-CHAT_LINES);
  $("#chatLog").replaceChildren(...lines.map(chatLine));
}

export const clearChat = () => showLines([]);

// Partner text is untrusted: textContent only, trimmed to the same limit.
export function receiveChat(value) {
  const text = String(value ?? "")
    .trim()
    .slice(0, CHAT_MAX);
  if (text && !receiveGate()) showLines([...lines, { who: `P${partnerSlot() + 1}`, text, mine: false }]);
}

export function initChat() {
  $("#chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#chatInput");
    const text = input.value.trim().slice(0, CHAT_MAX);
    if (!text || !room.channel || room.localDev) return;
    const wait = sendGate();
    noteWait(wait);
    if (wait) return;
    send("chat", { text });
    showLines([...lines, { who: T("나", "You"), text, mine: true }]);
    input.value = "";
  });
}
