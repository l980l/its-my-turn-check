import { EVENTS, on } from "../core/events.js";
import { COMBO_COLORS } from "../core/palette.js";
import { party } from "../core/party.js";
import { START_PIECES } from "../core/pieces.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { FIELD_ITEMS } from "../rules/field-items.js";
import { scoreMultiplier, xpNeed } from "../rules/progress.js";
import * as TraitSystem from "../rules/traits.js";
import { ui } from "./dom.js";
import { clearHeldTraitFx, closeHeldTrait } from "./held-traits.js";
import { traitIcon } from "./trait-icons.js";

export function renderHud() {
  const requiredXp = xpNeed();
  const progress = Math.max(0, Math.min(requiredXp, state.player.xp));
  ui.hp.textContent = state.wave;
  ui.level.textContent = `Lv. ${state.player.rank + 1}`;
  ui.xp.textContent = `${state.player.xp} / ${requiredXp}`;
  ui.xpFill.style.width = `${(progress / requiredXp) * 100}%`;
  ui.xpProgress.setAttribute("aria-valuemax", String(requiredXp));
  ui.xpProgress.setAttribute("aria-valuenow", String(progress));
  ui.xpProgress.setAttribute("aria-valuetext", `${state.player.xp} / ${requiredXp}`);
  ui.score.textContent = state.score.toLocaleString();
  // A co-op team plays for the mean of both pieces' multipliers (coop.js teamMultiplier).
  const factor =
    state.startPiece === "coop"
      ? party.session.roster.reduce(
          (sum, p) => sum + (START_PIECES.find((option) => option.piece === p.piece)?.multiplier || 1),
          0,
        ) / party.session.roster.length
      : scoreMultiplier();
  ui.scoreMultiplier.textContent = state.startPiece && factor !== 1 ? `×${factor.toFixed(2).replace(/0$/, "")}` : "";
  const synergies = TraitSystem.activeSynergies(state.player.traits);
  const traitKey = state.player.traits
    .map((id) => `${id}:${state.player.traitLevels[id] || 1}:${Boolean(state.player.mastered[id])}`)
    .join("|");
  if (state.heldTraitKey !== traitKey) {
    state.heldTraitKey = traitKey;
    closeHeldTrait();
    ui.heldSlots.forEach((button, index) => {
      clearHeldTraitFx(button);
      const id = state.player.traits[index];
      const trait = id
        ? TraitSystem.atLevel(id, state.player.traitLevels[id] || 1, Boolean(state.player.mastered[id]))
        : null;
      button.disabled = !trait;
      button.innerHTML = trait ? traitIcon(trait.id) : "";
      // No native title: the hover tip below shows the full description.
      button.setAttribute(
        "aria-label",
        trait
          ? trait.name +
              (trait.mastered ? T(" · 달인", " · Mastered") : ` · Lv. ${trait.level}`) +
              T(" 설명", " details")
          : T("빈 특성 슬롯 ", "Empty trait slot ") + (index + 1),
      );
      button.setAttribute("aria-expanded", "false");
      if (trait) button.dataset.level = String(trait.level);
      else delete button.dataset.level;
      button.dataset.mastered = String(Boolean(trait?.mastered));
      button.dataset.synergy = String(synergies.some((synergy) => synergy.recipe.includes(id)));
      const synergy = synergies.find((entry) => entry.recipe.includes(id));
      if (synergy) button.style.setProperty("--synergy-color", synergy.color);
      else button.style.removeProperty("--synergy-color");
    });
  }
}

// Rule-critical counters the board does not draw: shown as chips under the XP bar.
function statusChips() {
  const chips = [];
  const turnWord = (n) => (n === 1 ? "turn" : "turns");
  if (state.phase === "enemy" && state.noMove) chips.push(["#ff5577", T("갈 수 있는 칸 없음", "No moves available")]);
  if (state.grace > 0)
    chips.push([
      "#53f0e4",
      T(`준비 턴 <b>${state.grace}</b> · 잡히지 않음`, `Safe for <b>${state.grace}</b> ${turnWord(state.grace)}`),
    ]);
  if (state.invincibleBeats > 0)
    chips.push([
      FIELD_ITEMS.aegis.color,
      T(
        `무적 <b>${state.invincibleBeats}</b>턴`,
        `Invincible <b>${state.invincibleBeats}</b> ${turnWord(state.invincibleBeats)}`,
      ),
    ]);
  if (state.rangeBoostMoves > 0)
    chips.push([
      FIELD_ITEMS.stride.color,
      T(
        `사거리 +2 · <b>${state.rangeBoostMoves}</b>회`,
        `Range +2 · <b>${state.rangeBoostMoves}</b> ${state.rangeBoostMoves === 1 ? "move" : "moves"}`,
      ),
    ]);
  if (state.extendedMoves > 0)
    chips.push([
      FIELD_ITEMS.necklace.color,
      T(`처치 없이 턴 유지 <b>${state.extendedMoves}</b>회`, `Extra moves <b>${state.extendedMoves}</b>`),
    ]);
  if (state.riskBeats > 0)
    chips.push([
      "#f45cf4",
      T(
        `위험 계약 <b>${state.riskBeats}</b>턴`,
        `Risky Contract <b>${state.riskBeats}</b> ${turnWord(state.riskBeats)}`,
      ),
    ]);
  return chips;
}

export function renderStatusChips() {
  const chips = state.running ? statusChips() : [];
  const key = chips.map((chip) => chip.join()).join("|");
  if (state.statusChipKey === key) return;
  state.statusChipKey = key;
  ui.statusChips.innerHTML = chips.map(([color, text]) => `<li style="--chip:${color}">${text}</li>`).join("");
}

export function advanceGrowthNotice(dt = 0) {
  if (state.growthNoticeActive) {
    state.growthNoticeActive.life -= dt;
    if (state.growthNoticeActive.life > 0) return;
    state.growthNoticeActive = null;
  }
  const next = state.growthNotices.shift();
  if (!next) {
    ui.growthNotice.classList.add("hidden");
    return;
  }
  state.growthNoticeActive = { ...next, life: 2.8 };
  ui.growthKind.textContent =
    next.kind === "mastery" ? T("달인 진화", "Mastery") : T("숨겨진 시너지", "Hidden synergy");
  // Co-op sends the queue to the partner, so it holds ids and each player reads the text in their own language.
  const shown =
    next.kind === "mastery"
      ? TraitSystem.MASTERIES[next.id]
      : TraitSystem.SYNERGIES.find((synergy) => synergy.id === next.id);
  ui.growthName.textContent = shown?.name || "";
  ui.growthCopy.textContent =
    next.kind === "mastery"
      ? T("숙련이 완성되어 특성이 진화했습니다.", "This trait has reached its mastered form.")
      : shown?.desc || "";
  ui.growthNotice.dataset.kind = next.kind;
  ui.growthNotice.style.setProperty("--growth-color", next.color);
  ui.growthNotice.classList.remove("hidden");
}

let comboStepTimer = 0;
let comboHideTimer = 0;

export function hideCombo() {
  clearTimeout(comboStepTimer);
  clearTimeout(comboHideTimer);
  ui.combo.classList.remove("show");
}

function showCombo(chain, fromChain) {
  clearTimeout(comboStepTimer);
  clearTimeout(comboHideTimer);
  const first = Math.max(1, Math.min(chain, fromChain + 1));
  function showStep(value) {
    const color = COMBO_COLORS[(value - 1) % COMBO_COLORS.length];
    state.displayChain = value;
    ui.combo.textContent = `CHAIN × ${value}`;
    ui.combo.style.color = color;
    ui.combo.style.textShadow = `0 3px 0 #08091a, 0 0 22px ${color}99`;
    ui.combo.classList.remove("show");
    void ui.combo.offsetWidth;
    ui.combo.classList.add("show");
    if (value < chain) {
      comboStepTimer = setTimeout(() => showStep(value + 1), 92);
    } else {
      comboHideTimer = setTimeout(() => ui.combo.classList.remove("show"), 980);
    }
  }
  showStep(first);
}

function showStatus({ phase, beat, hint }) {
  if (phase !== undefined) ui.phase.textContent = phase;
  if (beat !== undefined) ui.beat.textContent = beat;
  if (hint !== undefined) ui.hint.textContent = hint;
}

export function initHud() {
  on(EVENTS.statsChanged, renderHud);
  on(EVENTS.status, showStatus);
  on(EVENTS.chainGrew, ({ chain, from }) => showCombo(chain, from));
  on(EVENTS.chainEnded, hideCombo);
  on(EVENTS.growthNoticed, () => advanceGrowthNotice());
  on(EVENTS.runReset, () => ui.growthNotice.classList.add("hidden"));
}
