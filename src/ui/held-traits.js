import { EVENTS, on } from "../core/events.js";
import { COMBO_COLORS } from "../core/palette.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import * as EnemyTraits from "../rules/enemy-traits.js";
import * as TraitSystem from "../rules/traits.js";
import { ui } from "./dom.js";
import { pointer } from "./pointer.js";

export function closeHeldTrait() {
  state.heldTraitIndex = null;
  ui.heldDetails.classList.add("hidden");
  ui.heldSlots.forEach((button) => button.setAttribute("aria-expanded", "false"));
}

// Matches the .hud [data-level] colours; the hover tip sits outside the HUD.
const TRAIT_LEVEL_COLORS = { 1: "#b9c5dc", 2: "#6ee7b7", 3: "#d66efd", 4: "#ffd166", 5: "#ff9f43" };

// Name and description of a held trait, shared by the tap panel and the hover tip.
export function heldTraitInfo(index) {
  const id = state.player?.traits[index];
  if (!id) return null;
  const trait = TraitSystem.atLevel(id, state.player.traitLevels[id] || 1, Boolean(state.player.mastered[id]));
  const synergies = TraitSystem.activeSynergies(state.player.traits).filter((synergy) => synergy.recipe.includes(id));
  const effectCopy = trait.desc
    .replaceAll(" / ", "\n")
    .replaceAll(" · 재사용 ", "\n재사용 ")
    .replace(/ · (?=\d+-turn cooldown)/g, "\n");
  return {
    trait,
    name: trait.name + (trait.mastered ? T(" · 달인", " · Mastered") : ` · Lv. ${trait.level}`),
    copy:
      effectCopy +
      synergies
        .map(
          (synergy) =>
            `\n\n${T("시너지", "Synergy")} · ${synergy.name}\n${synergy.recipe
              .map((part) => TraitSystem.atLevel(part).name)
              .join(" + ")}\n${synergy.desc}`,
        )
        .join("") +
      (!trait.mastered &&
      trait.level >= (TraitSystem.MASTERIES[id]?.level || TraitSystem.MAX_LEVEL) &&
      state.player.traitXp[id] > 0
        ? T("\n\n낯선 힘이 응축되고 있습니다.", "\n\nA strange power is gathering.")
        : ""),
    color: trait.mastered ? "#ffe69b" : TRAIT_LEVEL_COLORS[trait.level] || TRAIT_LEVEL_COLORS[1],
  };
}

function toggleHeldTrait(index) {
  const info = heldTraitInfo(index);
  if (!info) return;
  const trait = info.trait;
  if (state.heldTraitIndex === index) {
    closeHeldTrait();
    return;
  }
  state.heldTraitIndex = index;
  ui.heldName.textContent = info.name;
  ui.heldCopy.textContent = info.copy;
  ui.heldDetails.dataset.level = String(trait.level);
  ui.heldDetails.classList.remove("hidden");
  ui.heldSlots.forEach((button, i) => button.setAttribute("aria-expanded", String(i === index)));
}

export function clearHeldTraitFx(button) {
  button.traitAnimation?.cancel();
  (button.traitParticles || []).forEach(({ node, animation }) => {
    animation.cancel();
    node.remove();
  });
  button.traitParticles = [];
}

// How strongly a slot reacts to a chain. CHAIN 1–2 keep the small pulse; from CHAIN 3 the bounce,
// glow and sparks grow until CHAIN 10, CHAIN 5+ adds a shock ring, and CHAIN 8+ turns the sparks
// into every chain colour with a second ring.
function flashStrength(chain) {
  return {
    color: COMBO_COLORS[(Math.max(1, chain) - 1) % COMBO_COLORS.length],
    heat: Math.max(0, Math.min(1, (chain - 2) / 8)),
    rings: Number(chain >= 5) + Number(chain >= 8),
    sparks: Math.min(18, 6 + 2 * Math.max(0, chain - 2)),
  };
}

function bounceFrames(index, { color, heat }, reduced) {
  const lift = +(3 + 5 * heat).toFixed(1);
  const grow = +(1.08 + 0.17 * heat).toFixed(2);
  const ring = +(2 + 6 * heat).toFixed(1);
  const glow = +(3 + 9 * heat).toFixed(1);
  return [
    {
      color,
      borderColor: color,
      boxShadow: `0 0 0 0 ${color}88`,
      filter: `drop-shadow(0 0 2px ${color})`,
      transform: "translateY(0) scale(1)",
    },
    {
      color,
      borderColor: color,
      boxShadow: `0 0 0 ${ring}px ${color}44`,
      filter: `drop-shadow(0 0 ${glow}px ${color})${heat > 0.6 ? " brightness(1.4)" : ""}`,
      transform: reduced
        ? "none"
        : `translateY(-${lift}px) scale(${grow})${
            heat > 0.3 ? ` rotate(${(index % 2 ? -1 : 1) * Math.round(6 * heat)}deg)` : ""
          }`,
      offset: 0.3,
    },
    {
      color: "var(--trait-color)",
      borderColor: "var(--trait-color)",
      boxShadow: `0 0 0 ${+(4 + 8 * heat).toFixed(1)}px ${color}00`,
      filter: "none",
      transform: "translateY(0) scale(1)",
    },
  ];
}

// Adds a short-lived piece of the effect to the slot and removes it when its animation ends.
function trackParticle(button, node, animation) {
  button.appendChild(node);
  button.traitParticles.push({ node, animation });
  animation.onfinish = () => {
    node.remove();
    button.traitParticles = button.traitParticles.filter((particle) => particle.node !== node);
  };
}

function addSparks(button, chain, { color, heat, sparks }) {
  for (let i = 0; i < sparks; i++) {
    const angle = (i * 2 * Math.PI) / sparks + Math.PI / 6;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const reach = 10 + 16 * heat;
    const spin = (i * 360) / sparks;
    const node = document.createElement("span");
    node.className = "trait-slot-spark";
    node.setAttribute("aria-hidden", "true");
    node.style.background = chain >= 8 ? COMBO_COLORS[i % COMBO_COLORS.length] : color;
    node.style.left = `${50 + dx * 44}%`;
    node.style.top = `${50 + dy * 44}%`;
    if (heat > 0) {
      node.style.width = `${(2 + heat).toFixed(1)}px`;
      node.style.height = `${(4 + 3 * heat).toFixed(1)}px`;
    }
    trackParticle(
      button,
      node,
      node.animate(
        [
          {
            opacity: 0.9,
            transform: `translate(-50%, -50%) rotate(${spin}deg) scale(${(1 + 0.5 * heat).toFixed(2)})`,
          },
          {
            opacity: 0,
            transform: `translate(calc(-50% + ${(dx * reach).toFixed(1)}px), calc(-50% + ${(dy * reach).toFixed(
              1,
            )}px)) rotate(${spin + 25 + 90 * heat}deg) scale(0.3)`,
          },
        ],
        { duration: Math.round(300 + 200 * heat) + i * 12, easing: "ease-out" },
      ),
    );
  }
}

function addRings(button, chain, { color, heat, rings }) {
  for (let r = 0; r < rings; r++) {
    const node = document.createElement("span");
    node.className = "trait-slot-ring";
    node.setAttribute("aria-hidden", "true");
    node.style.borderColor = r ? COMBO_COLORS[(chain + 2) % COMBO_COLORS.length] : color;
    trackParticle(
      button,
      node,
      node.animate(
        [
          { opacity: 0.95, transform: "scale(1)" },
          { opacity: 0, transform: `scale(${(1.7 + 0.5 * heat + 0.4 * r).toFixed(2)})` },
        ],
        { duration: 420 + 160 * r, delay: 90 * r, easing: "ease-out" },
      ),
    );
  }
}

// Trait slots flash in the chain colour when their trait fires.
export function flashHeldTraits(ids, chain) {
  const strength = flashStrength(chain);
  ui.heldSlots.forEach((button, index) => {
    if (!ids.has(state.player.traits[index]) || !button.animate) return;
    clearHeldTraitFx(button);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = Math.round(320 + 280 * strength.heat);
    button.traitAnimation = button.animate(bounceFrames(index, strength, reduced), { duration, easing: "ease-out" });
    if (reduced) return;
    addSparks(button, chain, strength);
    addRings(button, chain, strength);
  });
}

export function inspectEnemy(enemy) {
  const traits = EnemyTraits.traitsOf(enemy);
  if (!traits.length) return;
  closeHeldTrait();
  ui.heldName.textContent =
    traits.map((id) => EnemyTraits.definitions[id].name).join(" · ") + T(" · 적 특성", " · Enemy trait");
  ui.heldCopy.textContent =
    traits
      .map((id) => {
        const data = EnemyTraits.definitions[id];
        return (traits.length > 1 ? `${data.name}\n` : "") + data.desc;
      })
      .join("\n\n") +
    (traits.includes("split")
      ? `\n\n${T(`남은 분열: ${enemy.splitsLeft}회`, `Splits left: ${enemy.splitsLeft}`)}`
      : "");
  ui.heldDetails.dataset.level = "1";
  ui.heldDetails.classList.remove("hidden");
}

export function initHeldTraits() {
  on(EVENTS.traitsFired, ({ ids, chain }) => flashHeldTraits(ids, chain));
  on(EVENTS.runReset, closeHeldTrait);
  ui.heldSlots.forEach((button) => {
    button.addEventListener("click", () => toggleHeldTrait(Number(button.dataset.slot)));
    button.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") pointer.heldSlot = Number(button.dataset.slot);
    });
    button.addEventListener("pointerleave", () => {
      pointer.heldSlot = null;
    });
  });
  ui.heldClose.addEventListener("click", closeHeldTrait);
}
