import { EVENTS, emit } from "../core/events.js";
import { PIECE_GLYPHS } from "../core/pieces.js";
import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { currentBoss, terrainAt } from "../rules/board.js";
import { BOSS_TYPES, chooseSafeCells, spawnBoss } from "../rules/bosses.js";
import { addBurst } from "../rules/effects.js";
import * as EnemyTraits from "../rules/enemy-traits.js";
import { updateHiddenGrowth } from "../rules/growth.js";
import { refreshMoves } from "../rules/movement.js";
import { announce } from "../rules/status.js";
import * as TraitSystem from "../rules/traits.js";
import { ui } from "../ui/dom.js";
import { traitIcon } from "../ui/trait-icons.js";

const PIECE_MOVES = {
  pawn: T("8방향 1칸", "1 tile in any direction"),
  knight: T("L자 이동", "Moves in an L"),
  bishop: T("대각선 3칸 · 위로 1칸", "3 tiles diagonally · 1 up"),
  rook: T("직선 3칸 이동", "3 tiles straight"),
  queen: T("8방향 3칸", "3 tiles in any direction"),
  king: T("8방향 1칸 · XP ×1.5", "1 tile in any direction · XP ×1.5"),
};
const BOSS_ATTACKS = {
  rook: T("화살표 길로 돌진", "Charges along an arrow"),
  bishop: T("대각선 돌진, 지나간 칸 막힘", "Charges diagonally and blocks the tiles it crosses"),
  queen: T("네 보스의 공격을 차례로 사용", "Uses all four bosses’ attacks in turn"),
  bloodQueen: T("일반 적 처치로 봉인 해제", "Kill regular enemies to break its seals"),
  checkmateBishop: T("SAFE 칸에 서야 생존", "Stand on a SAFE tile to survive"),
};

const levelOf = (id) => state.player.traitLevels[id] || 1;
const owns = (id) => state.player.traits.includes(id);

function enemyTraitSets() {
  const { ids } = EnemyTraits;
  const pairs = ids.flatMap((id, i) => ids.slice(i + 1).map((other) => [id, other]));
  return [...ids.map((id) => [id]), ...pairs, [...ids]];
}

function devBoss(kind = "rook") {
  if (!state.running || ["upgrade", "dead"].includes(state.phase)) return;
  if (currentBoss()) {
    announce(T("DEV: 이미 보스 몬스터가 보드에 있습니다.", "DEV: There is already a boss on the board."));
    return;
  }
  spawnBoss(kind);
  refreshMoves();
  const boss = currentBoss();
  const sanctuary = boss?.bossPhase === "sanctuary";
  if (sanctuary) chooseSafeCells(boss);
  emit(EVENTS.statsChanged);
  const result = sanctuary
    ? T(" — SAFE 칸으로 이동하세요.", " — move to a SAFE tile.")
    : T("를 소환했습니다.", " spawned.");
  announce(`DEV: ${BOSS_TYPES[kind].name}${result}`);
}

// Each picker lists its options and carries out the picked one. `apply` returns false to keep the window open.
const PICKERS = {
  piece: {
    title: T("기물을 즉시 변경", "Change piece now"),
    options: () =>
      Object.keys(PIECE_GLYPHS).map((id) => ({
        id,
        icon: PIECE_GLYPHS[id],
        name: id.toUpperCase(),
        desc: PIECE_MOVES[id],
      })),
    apply({ id, name }) {
      state.player.piece = id;
      announce(T(`DEV: ${name}로 변경했습니다.`, `DEV: Changed to ${name}.`));
    },
  },
  enemy: {
    title: T("특성 적 소환", "Spawn a trait enemy"),
    options: () =>
      enemyTraitSets().map((ids) => ({
        id: ids.join("+"),
        enemyTraits: ids,
        icon: "♟",
        name: ids.map((id) => EnemyTraits.definitions[id].name).join(" + "),
        desc: ids.map((id) => EnemyTraits.definitions[id].desc).join(" / "),
      })),
    apply({ name, enemyTraits }) {
      const cell = state.moves.find(
        ({ x, y }) => !state.enemies.some((enemy) => enemy.x === x && enemy.y === y) && !terrainAt(x, y),
      );
      if (!cell) return false;
      state.enemies.push({
        x: cell.x,
        y: cell.y,
        type: "pawn",
        hp: 1,
        maxHp: 1,
        face: { x: 0, y: 1 },
        trait: enemyTraits[0],
        enemyTraits: [...enemyTraits],
        splitsLeft: enemyTraits.includes("split") ? 2 : 0,
      });
      announce(T(`DEV: ${name} 적을 소환했습니다.`, `DEV: Spawned an enemy with ${name}.`));
      return true;
    },
  },
  boss: {
    title: T("소환할 보스를 선택하세요", "Choose a boss to spawn"),
    options: () =>
      Object.entries(BOSS_TYPES).map(([id, { name, piece }]) => ({
        id,
        icon: PIECE_GLYPHS[piece || id],
        name,
        desc: BOSS_ATTACKS[id],
      })),
    apply: ({ id }) => devBoss(id),
  },
  trait: {
    title: T("특성 획득 / 강화", "Gain / upgrade a trait"),
    options: () =>
      TraitSystem.traits.map(({ id, name }) => {
        const owned = owns(id);
        const level = owned ? levelOf(id) + 1 : 1;
        const icon = traitIcon(id);
        if (owned && level > TraitSystem.MAX_LEVEL)
          return { id, name, icon, disabled: true, desc: T("최대 Lv. 5", "Max Lv. 5") };
        if (!owned && state.player.traits.length >= TraitSystem.SLOT_LIMIT)
          return { id, name, icon, disabled: true, desc: T("슬롯이 가득 찼습니다", "All slots are full") };
        const step = owned ? `Lv. ${level - 1} → ${level}` : "Lv. 1";
        return { id, name, icon, level, desc: `${step} · ${TraitSystem.atLevel(id, level).desc}` };
      }),
    apply({ id, name, level }) {
      if (!owns(id)) state.player.traits.push(id);
      state.player.traitLevels[id] = level;
      announce(`DEV: ${name} Lv. ${level}`);
    },
  },
  master: {
    title: T("달인 진화 테스트", "Test Mastery"),
    options: () =>
      TraitSystem.traits.map(({ id, name }) => {
        const mastered = Boolean(state.player.mastered[id]);
        let desc = T("Lv.5와 숙련 조건을 채워 진화합니다", "Raises it to Lv. 5 and masters it");
        if (!owns(id)) desc = T("먼저 특성을 획득하세요", "Gain this trait first");
        else if (mastered) desc = T("달인 진화 완료", "Mastered");
        return { id, name, icon: traitIcon(id), disabled: !owns(id) || mastered, desc };
      }),
    apply({ id }) {
      const { traitLevels, traitXp } = state.player;
      traitLevels[id] = TraitSystem.MAX_LEVEL;
      traitXp[id] = Math.max(traitXp[id] || 0, TraitSystem.MASTERIES[id].requiredXp);
    },
  },
};

function pick(picker, option) {
  if (option.disabled || picker.apply(option) === false) return;
  updateHiddenGrowth();
  refreshMoves();
  emit(EVENTS.statsChanged);
  addBurst(state.player.x, state.player.y, "#ffd166", 24);
  closeDevPick();
}

function optionButton(picker, option) {
  const button = document.createElement("button");
  button.disabled = Boolean(option.disabled);
  button.innerHTML = `<b>${option.icon}</b><strong>${option.name}</strong><span>${option.desc}</span>`;
  button.addEventListener("click", () => pick(picker, option));
  return button;
}

export function openDevPick(kind) {
  if (!state.running || ["upgrade", "dead", "devpick"].includes(state.phase)) return;
  const picker = PICKERS[kind];
  state.devReturnPhase = state.phase;
  state.phase = "devpick";
  ui.devPickTitle.textContent = picker.title;
  ui.devPickOptions.replaceChildren(...picker.options().map((option) => optionButton(picker, option)));
  ui.devPick.classList.remove("hidden");
}

export function closeDevPick() {
  ui.devPick.classList.add("hidden");
  state.phase = state.devReturnPhase || "player";
  state.devReturnPhase = null;
}
