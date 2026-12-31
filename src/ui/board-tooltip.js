import { distance } from "../core/geometry.js";
import { PIECE_NAMES } from "../core/pieces.js";
import { state } from "../core/state.js";
import { T, units } from "../core/text.js";
import { cellSize, cellToScreen, uiScale, view } from "../core/viewport.js";
import { canvas } from "../render/canvas.js";
import { edgeEnemyTargets } from "../render/edge-markers.js";
import * as EnemyTraitIcons from "../render/enemy-trait-icons.js";
import { terrainAt } from "../rules/board.js";
import { BOSS_CHAIN, BOSS_EVERY, BOSS_RAGE_TURNS } from "../rules/bosses.js";
import * as EnemyTraits from "../rules/enemy-traits.js";
import { FIELD_ITEMS } from "../rules/field-items.js";
import { ui } from "./dom.js";
import { heldTraitInfo } from "./held-traits.js";
import { pointer } from "./pointer.js";
import { TUTORIAL_ITEMS, TUTORIAL_TERRAIN } from "./tutorial.js";

// Tooltips wait for the mouse to rest on the same target.
let hoverKey = "";
let hoverSince = 0;
const HOVER_TIP_MS = 2000;
// A held trait slot is hovered to read it, so its tip comes sooner.
const HELD_TIP_MS = 600;

// The enemy trait badge under a canvas point, on the board or on an edge marker.
export function traitBadgeAt(tx, ty) {
  for (const enemy of state.enemies) {
    const q = cellToScreen(enemy.x, enemy.y);
    const badge = EnemyTraitIcons.layout(q.x, q.y, cellSize(), EnemyTraits.traitsOf(enemy)).find(
      (badge) => Math.hypot(tx - badge.x, ty - badge.y) <= Math.max(12, badge.size * 0.55),
    );
    if (badge) return { enemy, id: badge.id };
  }
  for (const { e: enemy, x, y } of edgeEnemyTargets()) {
    const badge = EnemyTraitIcons.layout(x, y, cellSize(), EnemyTraits.traitsOf(enemy), { edge: true }).find(
      (badge) => Math.hypot(tx - badge.x, ty - badge.y) <= badge.size * 0.6,
    );
    if (badge) return { enemy, id: badge.id };
  }
  return null;
}

const ENEMY_MOVES = {
  pawn: T("8방향으로 1칸", "1 tile in any direction"),
  king: T("8방향으로 1칸", "1 tile in any direction"),
  knight: T("L자로 뛰어 이동", "in an L"),
  bishop: T("대각선으로 최대 3칸", "up to 3 tiles diagonally"),
  rook: T("상하좌우 직선으로 최대 3칸", "up to 3 tiles up, down, left or right"),
  queen: T("8방향 직선으로 최대 3칸", "up to 3 tiles in any direction"),
};
// Each boss's pattern in plain words, for the hover tooltip.
const BOSS_FIGHTS = {
  charge: T(
    "화살표 방향으로 최대 5칸을 돌진합니다. 돌진 길에 서 있으면 잡힙니다. 벽이나 다른 적에 부딪히면 스스로 내구도 1을 잃습니다.",
    "Charges up to 5 tiles along the arrow and captures you if you’re in its path. It loses 1 durability if it hits a wall or another enemy.",
  ),
  void: T(
    "대각선 한 줄을 붉은 선으로 예고하고 돌진합니다. 그 줄 위에 서 있으면 잡힙니다. 지나간 칸은 6턴 동안 막힙니다.",
    "Marks a diagonal with a red line, then charges and captures you if you’re on it. The tiles it crosses stay blocked for 6 turns.",
  ),
  blood: T(
    "봉인된 동안에는 공격할 수 없습니다. 일반 적을 처치해 봉인을 풀면 3턴 동안 열리고, 매 턴 한 번씩 공격할 수 있습니다. 그 뒤 다시 봉인되며, 그때부터는 봉인 중에도 붉은 선으로 공격합니다.",
    "Kill regular enemies to break its seals. It then opens for 3 turns, and you can attack it once per turn. After it seals again, it also attacks along red lines while sealed.",
  ),
  sanctuary: T(
    "심판을 예고합니다. SAFE 칸에 서 있지 않으면 잡힙니다. SAFE 칸은 심판마다 줄어듭니다. 금색 SAFE 칸에 서면 바로 공격할 수 있는 자리에 보스가 나타납니다.",
    "Gives warning of a judgement that captures you unless you’re on a SAFE tile. There are fewer SAFE tiles each time. Stand on a gold one and the boss appears where you can attack it right away.",
  ),
};
const BOSS_PHASES = {
  sealed: T("지금: 봉인 중", "Now: sealed"),
  telegraph: T("지금: 예고 중", "Now: about to attack"),
  sanctuary: T("지금: 심판 예고 중", "Now: judgement is coming"),
  vulnerable: T("지금: 공격 가능", "Now: can be attacked"),
  recover: T("지금: 회복 중", "Now: recovering"),
};

function bossLines(enemy, piece) {
  const lines = [];
  lines.push(`${T(`보스 · ${piece} · 내구도 `, `Boss · ${piece} · Durability `) + enemy.hp}/${enemy.maxHp}`);
  if (enemy.bossType === "queen")
    lines.push(T("다른 네 보스의 공격을 차례로 씁니다.", "Uses the other four bosses’ attacks in turn."));
  lines.push(BOSS_FIGHTS[enemy.gimmick] || "");
  lines.push(
    T(
      `내구도가 절반 이하가 되거나 ${BOSS_RAGE_TURNS}턴이 지나면 RAGE 상태로 더 위험해집니다.`,
      `At half durability or after ${BOSS_RAGE_TURNS} turns, it goes into RAGE and gets more dangerous.`,
    ) + (enemy.enraged ? T(" (지금 RAGE)", " (In RAGE now)") : ""),
  );
  lines.push(
    T(
      `청록색으로 빛날 때만 공격할 수 있습니다. 내구도는 1 줄고, ${BOSS_CHAIN}연속 처치 뒤에 때리면 2 줄어듭니다. ${
        BOSS_EVERY
      }턴 안에 처치하지 못하면 다음 보스로 바뀌고 보상은 없습니다.`,
      `Attack it while it glows cyan: 1 damage, or 2 after a ${BOSS_CHAIN}-kill streak. If it lasts ${
        BOSS_EVERY
      } turns, the next boss replaces it and you get no reward.`,
    ),
  );
  if (BOSS_PHASES[enemy.bossPhase])
    lines.push(
      BOSS_PHASES[enemy.bossPhase] +
        (enemy.seals ? `${T(" · 남은 봉인 ", " · Seals left ") + enemy.seals}/${enemy.sealMax || 4}` : ""),
    );
  return lines;
}

function enemyLines(enemy) {
  const traits = EnemyTraits.traitsOf(enemy);
  const lines = [];
  lines.push(
    `${T("내구도 ", "Durability ") + (enemy.hp || 1)}/${enemy.maxHp || enemy.hp || 1}${T(
      " · 이동: ",
      " · Moves: ",
    )}${ENEMY_MOVES[enemy.type] || T("1칸", "1 tile")}`,
  );
  if (traits.length)
    lines.push(
      T("특성: ", traits.length === 1 ? "Trait: " : "Traits: ") +
        traits.map((id) => EnemyTraits.definitions[id].name).join(", "),
    );
  if (traits.includes("split")) lines.push(T(`남은 분열: ${enemy.splitsLeft}회`, `Splits left: ${enemy.splitsLeft}`));
  if (EnemyTraits.isProtected(enemy, state.enemies))
    lines.push(
      T(
        "수호받는 중 — 옆의 수호 적이 특성 공격을 막습니다. 직접 공격은 가능합니다.",
        "Guarded — a Guardian next to it blocks trait attacks. Direct attacks still work.",
      ),
    );
  return lines;
}

// What one enemy is: piece, HP, how it moves, its traits, and whether a guardian shields it.
function enemyInfo(enemy, offscreen) {
  const piece = PIECE_NAMES[enemy.type] || enemy.type;
  const lines = enemy.boss ? bossLines(enemy, piece) : enemyLines(enemy);
  if (offscreen)
    lines.unshift(
      T(
        `화면 밖에 있는 적입니다. 거리 ${distance(enemy, state.player)}칸`,
        `This enemy is off-screen, ${units(distance(enemy, state.player), "tile")} away.`,
      ),
    );
  return {
    name:
      (offscreen ? T("화면 밖 · ", "Off-screen · ") : "") + (enemy.boss ? enemy.bossName : T("적 ", "Enemy ") + piece),
    copy: lines.join("\n"),
    color: enemy.boss ? "#ffd166" : "#ff8fa3",
  };
}

function badgeInfo(badge) {
  const data = EnemyTraits.definitions[badge.id];
  let copy =
    data.desc +
    (badge.id === "split"
      ? `\n${T(`남은 분열: ${badge.enemy.splitsLeft}회`, `Splits left: ${badge.enemy.splitsLeft}`)}`
      : "");
  if (EnemyTraits.isProtected(badge.enemy, state.enemies))
    copy += T("\n이 적은 지금 수호받는 중입니다.", "\nA Guardian is protecting this enemy.");
  return { name: data.name + T(" · 적 특성", " · Enemy trait"), copy, color: data.color };
}

function itemInfo(item) {
  const data = FIELD_ITEMS[item.type];
  const desc = TUTORIAL_ITEMS.find(([type]) => type === item.type)?.[1] || "";
  return {
    name: `${data.icon} ${data.name}${T(" · 아이템", " · Item")}`,
    copy: `${desc}\n${T(
      `밟으면 적용됩니다. ${item.life}턴 뒤 사라집니다.`,
      `Step on it to use it. Disappears in ${units(item.life, "turn")}.`,
    )}`,
    color: data.color,
  };
}

function emberInfo() {
  return {
    name: T("잔불", "Ember"),
    copy: T(
      "이 칸에서 턴을 끝내면 다음 적 턴에 폭발합니다.",
      "Explodes on the next enemy turn. Don’t end your turn here.",
    ),
    color: EnemyTraits.definitions.ember?.color || "#ff9f43",
  };
}

function terrainInfo(tile) {
  const terrain = TUTORIAL_TERRAIN.find(([, label]) => label.toLowerCase() === tile.type);
  if (!terrain) return null;
  return { name: terrain[0] + T(" · 지형", " · Terrain"), copy: terrain[3], color: terrain[2] };
}

// Everything the mouse can point at on the board, most specific first:
// a trait badge, an off-screen enemy marker, then the enemy, item, ember or terrain in that cell.
export function hoverInfoAt(tx, ty) {
  const badge = traitBadgeAt(tx, ty);
  if (badge) return badgeInfo(badge);
  const edge = edgeEnemyTargets().find((target) => Math.hypot(target.x - tx, target.y - ty) <= 22 * uiScale());
  if (edge) return enemyInfo(edge.e, true);
  const s = cellSize();
  const x = Math.round((tx - view.width / 2) / s + state.camera.x);
  const y = Math.round((ty - view.height / 2) / s + state.camera.y);
  const isHere = (thing) => thing.x === x && thing.y === y;
  const enemy = state.enemies.find(isHere);
  if (enemy) return enemyInfo(enemy, false);
  const item = state.items.find(isHere);
  if (item) return itemInfo(item);
  if (state.emberHazards.some(isHere)) return emberInfo();
  const tile = terrainAt(x, y);
  return tile ? terrainInfo(tile) : null;
}

// What the cursor is on. The open tap panel already shows a held trait, so its slot needs no tip.
function findHover() {
  if (!state.running) return { hit: null };
  const readsSlot = pointer.heldSlot !== null && ui.heldDetails.classList.contains("hidden");
  const slotHit = readsSlot ? heldTraitInfo(pointer.heldSlot) : null;
  if (slotHit) return { hit: slotHit, slot: ui.heldSlots[pointer.heldSlot] };
  return { hit: pointer.point ? hoverInfoAt(pointer.point.x, pointer.point.y) : null };
}

// A slot tip hangs below its slot; a board tip sits beside the cursor, or above the finger that opened it.
// The tip is placed in #app, the cursor is in board pixels, and the board starts below the HUD.
function tipAnchor(slot, box, app) {
  let anchor;
  if (slot) {
    const r = slot.getBoundingClientRect();
    anchor = { x: r.left - app.left - 16, y: r.top + r.height - app.top - 8 };
  } else {
    const board = canvas.getBoundingClientRect();
    anchor = { x: pointer.point.x + board.left - app.left, y: pointer.point.y + board.top - app.top };
  }
  if (!pointer.touchTip) return anchor;
  return { x: anchor.x - box.width / 2 - 16, y: anchor.y - box.height - cellSize() * 0.6 - 24 };
}

function showTip(hit, slot) {
  const tip = ui.enemyTraitTip;
  ui.enemyTraitTipName.textContent = hit.name;
  ui.enemyTraitTipCopy.textContent = hit.copy;
  tip.style.setProperty("--trait-color", hit.color);
  tip.classList.remove("hidden");
  // The tip is zoomed by the UI scale, so screen pixels are divided back into its own units.
  const scale = uiScale();
  const box = tip.getBoundingClientRect();
  const app = ui.app.getBoundingClientRect();
  const anchor = tipAnchor(slot, box, app);
  tip.style.left = `${Math.max(8, Math.min(app.width - box.width - 8, anchor.x + 16)) / scale}px`;
  tip.style.top = `${Math.max(8, Math.min(app.height - box.height - 8, anchor.y + 16)) / scale}px`;
}

// Mouse hover shows what is under the cursor. It is re-checked every frame
// because enemies and the camera move under the cursor.
export function updateEnemyTraitTip() {
  const { hit, slot } = findHover();
  canvas.style.cursor = hit && !slot ? "help" : "";
  const key = hit ? `${hit.name}\n${hit.copy}` : "";
  if (key !== hoverKey) {
    hoverKey = key;
    hoverSince = performance.now();
  }
  const rested = pointer.touchTip || performance.now() - hoverSince >= (slot ? HELD_TIP_MS : HOVER_TIP_MS);
  if (hit && rested) showTip(hit, slot);
  else ui.enemyTraitTip.classList.add("hidden");
}
