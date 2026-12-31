import * as TraitSystem from "../rules/traits.js";
import { $, ui } from "./dom.js";
import { traitIcon } from "./trait-icons.js";

export function renderTraitCodex() {
  ui.traitCodexList.textContent = "";
  const level = Number($("#traitLevelFilter [aria-checked='true']")?.dataset.level) || 1;
  TRAITS.map((trait) => TraitSystem.atLevel(trait.id, level)).forEach((trait) => {
    const entry = document.createElement("article");
    entry.className = "trait-codex-entry";
    const icon = document.createElement("div");
    icon.innerHTML = traitIcon(trait.id);
    const copy = document.createElement("div");
    const kind = document.createElement("p");
    kind.className = "trait-codex-kind";
    entry.dataset.level = String(level);
    kind.textContent = `Lv. ${level}`;
    const name = document.createElement("h3");
    name.textContent = trait.name;
    const description = document.createElement("p");
    description.textContent = trait.desc;
    copy.append(kind, name, description);
    entry.append(icon, copy);
    ui.traitCodexList.appendChild(entry);
  });
}

function openTraitCodex() {
  renderTraitCodex();
  ui.traitCodex.classList.remove("hidden");
}

function closeTraitCodex() {
  ui.traitCodex.classList.add("hidden");
}

const TRAITS = TraitSystem.traits;
// Level tabs behave as one radio group: click picks, arrow keys move and pick.
const traitLevelTabs = [...document.querySelectorAll("#traitLevelFilter [data-level]")];

function pickTraitLevel(tab) {
  traitLevelTabs.forEach((other) => {
    other.setAttribute("aria-checked", String(other === tab));
    other.tabIndex = other === tab ? 0 : -1;
  });
  renderTraitCodex();
}

export function initTraitCodex() {
  ui.traitCodexButton.addEventListener("click", openTraitCodex);
  ui.traitCodexClose.addEventListener("click", closeTraitCodex);
  traitLevelTabs.forEach((tab, index) => {
    tab.tabIndex = index ? -1 : 0;
    tab.addEventListener("click", () => pickTraitLevel(tab));
    tab.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = traitLevelTabs[(index + step + traitLevelTabs.length) % traitLevelTabs.length];
      pickTraitLevel(next);
      next.focus();
    });
  });
}
