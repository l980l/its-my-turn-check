import { T } from "../core/text.js";
import { startAuthority } from "./authority.js";
import { runAutopilot } from "./autopilot.js";
import { closeChannel } from "./connection.js";
import { $ } from "./dom.js";
import { engines, openSecondEngine } from "./engines.js";
import { renderGame } from "./game-view.js";
import { pickedPiece } from "./picks.js";
import { publish } from "./publish.js";
import { clearRoom, room } from "./room.js";
import { enterGame, showBothBoards } from "./screens.js";
import { isDevUnlocked, updateTools } from "./tools-view.js";

const SPEEDS = [1, 2, 4, 8, 16];
const PIECES = ["pawn", "knight", "bishop", "rook", "queen", "king"];
const TAPS_TO_SHOW = 5;
const after = (list, value) => list[(list.indexOf(value) + 1) % list.length];

function showControls(shown) {
  $("#devControls").hidden = !shown;
  $("#devToolsToggle").textContent = shown ? T("도구 숨기기", "Hide Tools") : T("도구 보기", "Show Tools");
  $("#devToolsToggle").setAttribute("aria-expanded", String(shown));
}

// Both players on one screen, without a connection.
async function startLocalTest() {
  closeChannel();
  clearRoom();
  Object.assign(room, { host: true, localDev: true, slot: 0, controlled: 0, autos: [true, true] });
  showBothBoards(true);
  const token = room.generation;
  await Promise.all([enterGame(), openSecondEngine()]);
  if (token !== room.generation) return; // left, or opened a room, while the second board was loading
  room.code = "LOCAL DEV";
  $("#roomCode").textContent = room.code;
  $("#pickScreen").hidden = true;
  showControls(true);
  if (!$("#devTraitSelect").options.length)
    $("#devTraitSelect").append(...engines[0].catalog.map(({ id, name }) => new Option(name, id)));
  startAuthority([pickedPiece(), pickedPiece()]);
}

function debug(action, value) {
  if (!room.localDev || !room.session) return;
  room.session.debug(action, value, room.controlled);
  publish();
}

function togglePause() {
  room.paused = !room.paused;
  room.session.pause(room.paused);
  updateTools();
}

function stepOnce() {
  room.paused = false;
  runAutopilot(true);
  room.paused = true;
  room.session.pause(true);
  room.session.step();
  publish();
}

function nextSpeed() {
  room.speed = after(SPEEDS, room.speed);
  room.session.speed(room.speed);
  updateTools();
}

function switchPlayer() {
  room.controlled = 1 - room.controlled;
  if (room.remote) renderGame();
  else updateTools();
}

let taps = [];

function countBadgeTap() {
  if (!isDevUnlocked()) return;
  const now = Date.now();
  taps = [...taps.filter((time) => now - time < 1000), now];
  if (taps.length < TAPS_TO_SHOW) return;
  taps = [];
  room.devShown = !room.devShown;
  updateTools();
}

const duringRun = (action) => () => {
  if (room.session) action();
};
const spawn = (type) => debug("spawn", { type, hp: Number($("#devEnemyHp").value) });
const BUTTONS = {
  "#devButton": startLocalTest,
  "#devRestart": startLocalTest,
  "#devRestartEnd": startLocalTest,
  "#devPause": duringRun(togglePause),
  "#devStep": duringRun(stepOnce),
  "#devSpeed": duringRun(nextSpeed),
  "#devPlayer": switchPlayer,
  "#devPiece": () => debug("piece", after(PIECES, engines[0].players()[room.controlled].piece)),
  "#devXp": () => debug("xp"),
  "#devTrait": () => debug("trait", $("#devTraitSelect").value),
  "#devMaster": () => debug("master", $("#devTraitSelect").value),
  "#devBoss": () => debug("boss", $("#devBossSelect").value),
  "#devSpawnpawn": () => spawn("pawn"),
  "#devSpawnrook": () => spawn("rook"),
  "#devClear": () => debug("clear"),
  "#devToolsToggle": () => showControls($("#devControls").hidden),
  "#netStatus": countBadgeTap,
};

function setAutos(autos) {
  room.autos = autos;
  updateTools();
}

export function initDevTools() {
  for (const [selector, action] of Object.entries(BUTTONS)) $(selector).addEventListener("click", () => action());
  $("#devAutoBoth").addEventListener("click", () =>
    setAutos(room.autos.every(Boolean) ? [false, false] : [true, true]),
  );
  for (const slot of [0, 1])
    $(`#devAuto${slot}`).addEventListener("click", () => setAutos(room.autos.map((on, i) => (i === slot ? !on : on))));
  $("#autoButton").addEventListener("click", () => {
    room.auto = !room.auto;
    updateTools();
  });
}
