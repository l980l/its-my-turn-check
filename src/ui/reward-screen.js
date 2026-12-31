import { EVENTS, on } from "../core/events.js";
import { party } from "../core/party.js";
import { PIECE_GLYPHS } from "../core/pieces.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { canRerollTraits, chooseUpgrade, rerollTraits } from "../rules/rewards.js";
import * as TraitSystem from "../rules/traits.js";
import { resolveRisk } from "../rules/turns.js";
import { ui } from "./dom.js";
import { traitIcon } from "./trait-icons.js";

// The reward screen's title and card text. The partner sees the same choice in co-op, so the text is
// made here from the choice itself, in the language of the player reading it.
function rewardTitle() {
  const p = state.player;
  const fallen = state.upgradeMode === "revive" && party.session?.fallenAlly();
  if (fallen) return T(`${fallen.label + (fallen.slot ? "를" : "을")} 살릴까요?`, `Revive ${fallen.label}?`);
  if (state.upgradeMode === "piece")
    return p.rank === 0 ? T("새 말로 승급합니다", "You’re promoted") : T("새 말이 정해졌습니다", "Your new piece");
  if (state.upgradeMode === "fork") return T("이번에는 무엇을 고를까요?", "Choose your reward");
  if (state.upgradeMode === "bonus") return T("모든 특성 강화 완료", "All traits are maxed out");
  return p.traits.length < TraitSystem.SLOT_LIMIT
    ? T("특성을 선택하세요", "Choose a trait")
    : T("강화할 특성을 선택하세요", "Choose a trait to upgrade");
}

function rewardCopy(option) {
  const p = state.player;
  const fallen = option.kind === "revive" && party.session?.fallenAlly();
  if (state.upgradeMode === "trait") return TraitSystem.atLevel(option.id, option.level);
  if (fallen)
    return {
      name: T(`${fallen.label} 부활`, `Revive ${fallen.label}`),
      desc: T("이번 보상 대신 동료가 내 옆에서 돌아옵니다", "Your partner returns next to you instead of this reward"),
    };
  if (option.kind === "reward")
    return {
      name: T("내 보상 받기", "Take My Reward"),
      desc: T("동료는 그대로 두고 이번 보상을 받습니다", "Take this reward and leave your partner down"),
    };
  if (option.id === "scoreBonus")
    return {
      name: T("점수 보너스", "Score Bonus"),
      desc: T("모든 특성이 최대 레벨입니다. 점수 +1,000", "Every trait is at max level. Score +1,000"),
    };
  if (option.kind === "piece")
    return {
      name: T("말 바꾸기", "Change Piece"),
      desc: T("현재 말이 무작위 기물로 바뀝니다", "Become a random different piece"),
    };
  if (option.kind === "trait") {
    const full = p.traits.length >= TraitSystem.SLOT_LIMIT;
    if (full && p.traits.every((id) => (p.traitLevels[id] || 1) >= TraitSystem.MAX_LEVEL))
      return { name: T("점수 보너스", "Score Bonus"), desc: T("점수 +1,000", "Score +1,000") };
    return full
      ? {
          name: T("특성 강화", "Upgrade Trait"),
          desc: T("보유 특성 하나의 레벨을 올립니다", "Raise the level of a trait you hold"),
        }
      : { name: T("특성 획득", "New Trait"), desc: T("새 특성 하나를 선택합니다", "Choose one new trait") };
  }
  return { name: "", desc: "" };
}

const PIECE_MOVES = {
  knight: T("L자 이동", "Moves in an L"),
  bishop: T("대각선 3칸 · 위로 1칸", "3 tiles diagonally · 1 up"),
  rook: T("직선 3칸 이동", "3 tiles straight"),
  queen: T("8방향 3칸 이동", "3 tiles in any direction"),
  king: T("8방향 1칸 · XP ×1.5", "1 tile in any direction · XP ×1.5"),
};

// A trait card says what the trait does, or what this upgrade changes, so the three choices
// compare without opening each description.
function traitCard({ id, level }) {
  const { player } = state;
  const next = TraitSystem.atLevel(id, level);
  const current = player.traits.includes(id) ? player.traitLevels[id] || 1 : 0;
  if (!current) return { name: next.name, copy: "Lv. 1", details: next.desc, effect: next.brief };
  return {
    name: next.name,
    copy: `Lv. ${current} → ${level}`,
    details: `${T("현재", "Now")} Lv. ${current} — ${TraitSystem.atLevel(id, current).desc}\n→ Lv. ${level} — ${next.desc}`,
    effect: TraitSystem.changeNote(id, current, level) || next.brief,
  };
}

function plainCard(option) {
  if (state.upgradeMode === "piece") return { name: option.toUpperCase(), copy: PIECE_MOVES[option] };
  const { name, desc } = rewardCopy(option);
  return { name, copy: desc };
}

function renderChoice(button, index) {
  const option = state.upgradeOptions[index];
  ui.choiceGroups[index].hidden = !option;
  if (!option) return;
  const isTrait = state.upgradeMode === "trait";
  const { name, copy, details = copy, effect = "" } = isTrait ? traitCard(option) : plainCard(option);
  const icon = button.querySelector("b");
  // In co-op the options come from the partner's device, so their text never becomes HTML.
  if (isTrait) icon.innerHTML = traitIcon(option.id);
  else icon.textContent = state.upgradeMode === "piece" ? PIECE_GLYPHS[option] : option.icon;
  button.querySelector("strong").textContent = name;
  if (isTrait) button.dataset.level = String(option.level);
  else delete button.dataset.level;
  const effectLine = button.querySelector(".choice-effect");
  effectLine.textContent = T(effect, effect.replaceAll(" · ", "\u00a0· ")); // a wrapped line never starts with the dot
  effectLine.hidden = !effect;
  const choice = name + (isTrait ? ` ${copy} · ${effect}` : "");
  button.setAttribute("aria-label", T(`${choice} 선택`, `Choose ${choice}`));
  button.querySelector("span").textContent = copy;
  button.querySelector("span").hidden = false;
  ui.choiceInfo[index].hidden = !isTrait;
  ui.choiceInfo[index].setAttribute("aria-label", name + T(" 설명", " details"));
  ui.choiceInfo[index].dataset.description = details;
}

export function renderChoices() {
  const isTrait = state.upgradeMode === "trait";
  ui.upgradePanel.dataset.mode = state.upgradeMode;
  ui.upgradeEyebrow.textContent = state.upgradeEyebrow;
  ui.upgradeTitle.textContent = rewardTitle();
  state.upgradeDescriptionIndex = null;
  ui.upgradeDetail.classList.add("hidden");
  ui.choiceInfo.forEach((button) => {
    button.hidden = true;
    button.setAttribute("aria-expanded", "false");
  });
  ui.reroll.hidden = !isTrait;
  ui.reroll.disabled = !canRerollTraits();
  ui.reroll.textContent = `${T("리롤", "Reroll")} · ${state.traitRerolls} / 2`;
  ui.reroll.title =
    isTrait && !ui.reroll.disabled
      ? T("새 후보로 변경", "Draw new traits")
      : T("다른 후보가 없거나 리롤을 모두 사용했습니다", "No rerolls or other traits left");
  ui.choices.forEach(renderChoice);
}

function toggleUpgradeDescription(index) {
  if (
    state.phase !== "upgrade" ||
    state.upgradeMode !== "trait" ||
    !state.upgradeOptions[index] ||
    performance.now() < (state.upgradeLock || 0)
  )
    return;
  state.upgradeDescriptionIndex = state.upgradeDescriptionIndex === index ? null : index;
  const expanded = state.upgradeDescriptionIndex !== null;
  ui.upgradeDetail.classList.toggle("hidden", !expanded);
  ui.choiceInfo.forEach((button, i) => button.setAttribute("aria-expanded", String(expanded && i === index)));
  if (expanded) {
    ui.upgradeDetail.dataset.level = String(state.upgradeOptions[index].level);
    ui.upgradeDetailName.textContent = rewardCopy(state.upgradeOptions[index]).name;
    ui.upgradeDetailCopy.textContent = ui.choiceInfo[index].dataset.description;
    // On a landscape phone the panel scrolls; bring the opened text into view.
    ui.upgradeDetail.scrollIntoView?.({ block: "nearest" });
  }
}

export function initRewardScreen() {
  on(EVENTS.rewardOpened, () => {
    renderChoices();
    ui.upgrade.classList.remove("hidden");
  });
  on(EVENTS.rewardChanged, renderChoices);
  on(EVENTS.rewardClosed, () => ui.upgrade.classList.add("hidden"));
  on(EVENTS.riskOffered, () => ui.risk.classList.remove("hidden"));
  on(EVENTS.riskClosed, () => ui.risk.classList.add("hidden"));
  ui.reroll.addEventListener("click", rerollTraits);
  ui.riskAccept.addEventListener("click", () => resolveRisk(true));
  ui.riskDecline.addEventListener("click", () => resolveRisk(false));
  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest(".upgrade-choice") && performance.now() < (state.upgradeLock || 0)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  ui.choices.forEach((b) => b.addEventListener("click", () => chooseUpgrade(Number(b.dataset.choice))));
  ui.choiceInfo.forEach((b) => b.addEventListener("click", () => toggleUpgradeDescription(Number(b.dataset.choice))));
}
