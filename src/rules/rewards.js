import { EVENTS, emit } from "../core/events.js";
import { forwardToSession, party } from "../core/party.js";
import { state } from "../core/state.js";
import { T, units } from "../core/text.js";
import { growChain } from "./chain.js";
import { addBurst } from "./effects.js";
import { updateHiddenGrowth } from "./growth.js";
import { refreshMoves } from "./movement.js";
import { STATUS, announce } from "./status.js";
import * as TraitSystem from "./traits.js";

export const PROMOTIONS = ["knight", "bishop", "rook", "queen", "king"];
// A new window ignores taps for a moment, so a tap meant for the board does not pick a card.
const OPEN_LOCK = 550;
const CHANGE_LOCK = 300;

const lockCards = (ms) => (state.upgradeLock = performance.now() + ms);
const cardsLocked = () => performance.now() < (state.upgradeLock || 0);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

function offerReward(mode, options, eyebrow) {
  state.upgradeMode = mode;
  state.upgradeOptions = options;
  state.upgradeEyebrow = eyebrow;
}

function changeCards() {
  lockCards(CHANGE_LOCK);
  emit(EVENTS.rewardChanged);
}

// Co-op team play offers the two-player catalog (BALANCE.traitCatalog); solo keeps its own.
function traitCatalog() {
  return party.session?.balance.teamTraits ? party.session.balance.traitCatalog : "solo";
}

function offerTraits(previous = []) {
  const { traits, traitLevels } = state.player;
  const options = TraitSystem.offer(Math.random, traits, traitLevels, previous, traitCatalog());
  if (options.length) offerReward("trait", options, "LEVEL UP");
  else offerReward("bonus", [{ id: "scoreBonus", icon: "✧", points: 1000 }], "LEVEL UP");
}

const offerPromotion = (pieces) => offerReward("piece", [pickOne(pieces)], "PROMOTION");

export function canRerollTraits() {
  if (state.upgradeMode !== "trait" || state.traitRerolls <= 0) return false;
  const { traits, traitLevels } = state.player;
  const eligible =
    traits.length < TraitSystem.SLOT_LIMIT
      ? TraitSystem.catalogOf(traitCatalog()).filter((trait) => !traits.includes(trait.id))
      : traits.filter((id) => (traitLevels[id] || 1) < TraitSystem.MAX_LEVEL);
  return eligible.length > state.upgradeOptions.length;
}

export function rerollTraits() {
  if (forwardToSession({ type: "reroll" })) return;
  if (state.phase !== "upgrade" || cardsLocked() || !canRerollTraits()) return;
  state.traitRerolls--;
  offerTraits(state.upgradeOptions.map((option) => option.id));
  changeCards();
}

export function openUpgrade(continueTurn = false, chainGain = 0) {
  const { rank } = state.player;
  // A chosen start piece keeps its piece: no promotion and no piece swap.
  const mayChangePiece = !state.startPiece;
  if (rank === 0 && mayChangePiece) offerPromotion(PROMOTIONS);
  else if (mayChangePiece && (rank + 1) % 5 === 0)
    offerReward(
      "fork",
      [
        { kind: "piece", icon: "♛" },
        { kind: "trait", icon: "✦" },
      ],
      `LEVEL ${rank + 1}`,
    );
  else offerTraits();
  // Co-op: a fallen ally can be revived instead of taking this reward. The
  // first promotion is never offered, so nobody stays a pawn forever.
  const fallen = rank > 0 && party.session?.fallenAlly();
  if (fallen && !fallen.wait) {
    state.upgradeHeld = { mode: state.upgradeMode, options: state.upgradeOptions, eyebrow: state.upgradeEyebrow };
    offerReward(
      "revive",
      [
        { kind: "revive", icon: "♙" },
        { kind: "reward", icon: "✦" },
      ],
      "ALLY DOWN",
    );
  }
  state.phase = "upgrade";
  state.upgradeContinueTurn = continueTurn;
  state.upgradeChainGain = chainGain;
  lockCards(OPEN_LOCK);
  emit(EVENTS.rewardOpened);
  announce(
    fallen?.wait
      ? T(
          `${fallen.label} 부활까지 ${fallen.wait}턴 · 레벨업 보상을 선택하세요.`,
          `${units(fallen.wait, "turn")} until ${fallen.label} can be revived · Choose a level-up reward.`,
        )
      : T("레벨업 보상을 선택하세요.", "Choose a level-up reward."),
  );
}

// Adds a new trait at level 1, or raises a held one by one level. Returns false for a card that is out of date.
function takeTrait(player, { id, level }) {
  const full = player.traits.length >= TraitSystem.SLOT_LIMIT;
  const current = player.traits.includes(id) ? player.traitLevels[id] || 1 : 0;
  const allowed = current ? full && current < TraitSystem.MAX_LEVEL : !full;
  if (!allowed || level !== current + 1) return false;
  if (!current) player.traits.push(id);
  player.traitLevels[id] = level;
  return true;
}

// What a picked card does in each kind of window.
const CHOICES = {
  revive({ kind }) {
    const held = state.upgradeHeld;
    state.upgradeHeld = null;
    if (kind !== "revive") {
      offerReward(held.mode, held.options, held.eyebrow);
      changeCards();
      return;
    }
    const ally = party.session.reviveAlly();
    finishUpgrade();
    announce(T(`${ally.label}${ally.slot ? "가" : "이"} 돌아왔습니다.`, `${ally.label} is back.`));
    addBurst(ally.x, ally.y, "#f1ffff", 40);
  },
  fork({ kind }) {
    if (kind === "piece") offerPromotion(PROMOTIONS.filter((piece) => piece !== state.player.piece));
    else offerTraits();
    changeCards();
  },
  piece(piece) {
    state.player.piece = piece;
    finishUpgrade();
  },
  bonus({ points }) {
    state.score += points;
    finishUpgrade();
  },
  trait(option) {
    if (takeTrait(state.player, option)) finishUpgrade();
  },
};

export function chooseUpgrade(index) {
  if (forwardToSession({ type: "upgrade", index })) return;
  if (state.phase !== "upgrade" || cardsLocked()) return;
  const option = state.upgradeOptions[index];
  if (option) CHOICES[state.upgradeMode]?.(option);
}

function finishUpgrade() {
  const { player, upgradeContinueTurn: continueTurn, upgradeChainGain: chainGain } = state;
  player.rank++;
  player.xp = 0;
  updateHiddenGrowth();
  refreshMoves();
  emit(EVENTS.statsChanged);
  emit(EVENTS.rewardClosed);
  state.upgradeContinueTurn = false;
  state.upgradeChainGain = 0;
  state.phase = continueTurn ? "player" : "enemy";
  state.elapsed = 0;
  if (continueTurn) {
    growChain(chainGain);
    state.flash = 1;
  }
  const piece = player.piece.toUpperCase();
  announce(
    state.upgradeMode === "piece"
      ? T(
          `${piece}${continueTurn ? "으로 승진! 한 번 더 움직이세요." : "으로 승진했습니다."}`,
          `Promoted to ${piece}${continueTurn ? "! Move again." : "."}`,
        )
      : T("특성 보상 선택을 마쳤습니다.", "Reward chosen."),
    continueTurn ? STATUS.yourMove : STATUS.enemyBeat,
  );
  addBurst(player.x, player.y, "#f45cf4", 34);
  emit(EVENTS.sound, { kind: "upgrade" });
}
