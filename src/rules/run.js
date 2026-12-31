import { EVENTS, emit } from "../core/events.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { rollBossOrder } from "./bosses.js";
import { addDeathBurst } from "./effects.js";
import { refreshMoves } from "./movement.js";
import { rememberRewind } from "./rewind-log.js";
import { STATUS, announce } from "./status.js";

const freshPawn = (x, y) => ({ x, y, type: "pawn", face: { x: 0, y: 1 }, hp: 1, maxHp: 1 });

const freshPlayer = () => ({
  x: 0,
  y: 0,
  hp: 5,
  xp: 0,
  rank: 0,
  piece: "pawn",
  traits: [],
  traitLevels: {},
  traitXp: {},
  mastered: {},
  masteryEscapeReady: false,
  moveNumber: 0,
  directKills: 0,
  traitMemory: {},
});

const freshRun = () => ({
  phase: "enemy",
  noMove: false,
  elapsed: 0,
  flash: 0,
  wave: 0,
  kills: 0,
  score: 0,
  death: 0,
  chain: 0,
  displayChain: 0,
  riskBeats: 0,
  items: [],
  emberHazards: [],
  terrain: [],
  terrainNotice: "",
  wormholeId: 0,
  bossOrder: rollBossOrder(),
  elapsedPlaySeconds: 0,
  difficultyClockAt: performance.now(),
  difficultyClockActive: false,
  traitRerolls: 2,
  discoveredSynergies: [],
  growthNotices: [],
  growthNoticeActive: null,
  itemCooldown: 0,
  invincibleBeats: 0,
  rangeBoostMoves: 0,
  extendedMoves: 0,
  devSpeed: 1,
  autoPlay: false,
  autoElapsed: 0,
  beat: 0.45,
  grace: 3,
  camera: { x: 0, y: 0 },
  particles: [],
  effects: [],
  trail: [],
  enemyTrail: [],
  rewindHistory: [],
  rewind: null,
  deathReason: "",
  upgradeOptions: [],
  // beginRun/restart set the chosen piece, and co-op sets "coop" when both players
  // chose; a pawn start (tests, old co-op) keeps the promotion path.
  startPiece: null,
  player: freshPlayer(),
  enemies: [freshPawn(0, -6), freshPawn(-2, -7)],
});

export function resetRun() {
  Object.assign(state, freshRun());
  emit(EVENTS.runReset);
  refreshMoves();
  emit(EVENTS.statsChanged);
}

export function startDeath() {
  rememberRewind(`CHECKMATE · ${state.deathReason || "CAPTURED"}`);
  state.phase = "dead";
  state.death = 0.55;
  announce(T("당신의 말이 체스판에서 부서집니다.", "Your piece shatters on the board."), STATUS.captured);
  addDeathBurst(state.player.x, state.player.y);
  emit(EVENTS.sound, { kind: "death" });
}
