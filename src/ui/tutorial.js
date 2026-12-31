import { CELL_DARK, CELL_LIGHT, COMBO_COLORS } from "../core/palette.js";
import { START_PIECES } from "../core/pieces.js";
import { T } from "../core/text.js";
import { uiScale } from "../core/viewport.js";
import * as EnemyTraitIcons from "../render/enemy-trait-icons.js";
import * as PieceArt from "../render/piece-art.js";
import { drawFieldItem, drawTerrainTile } from "../render/tiles.js";
import * as EnemyTraits from "../rules/enemy-traits.js";
import { FIELD_ITEMS } from "../rules/field-items.js";
import { ui } from "./dom.js";

export const TUTORIAL_ITEMS = [
  ["aegis", T("다음 적 턴 2회 동안 무적", "Invincible for the next 2 enemy turns")],
  ["stride", T("다음 3회 이동 사거리 +2", "Range +2 for your next 3 moves")],
  ["necklace", T("공격 없이 이동해도 2회까지 턴 유지", "Keep your turn after moving without an attack, up to 2 times")],
  ["judgement", T("보드 위 모든 적에게 1 피해", "1 damage to every enemy on the board")],
  ["chest", T("현재 턴 × 100점", "Current turn × 100 pts")],
];
export const TUTORIAL_TERRAIN = [
  [
    T("벽", "Wall"),
    "WALL",
    "#aeb7d3",
    T("지나갈 수 없고, 벽 너머로도 이동할 수 없음", "Blocks movement, including moves past it"),
    [
      [-1, 0],
      [0, 0],
      [1, 0],
      [1, -1],
    ],
  ],
  [
    T("증폭 지대", "Amplifier"),
    "AMPLIFIER",
    "#5a8dff",
    T("여기서 출발하면 사거리 +1", "Range +1 when you move from here"),
    [
      [-1, -1],
      [-1, 0],
      [0, 0],
      [1, 0],
    ],
  ],
  [
    T("감쇠 지대", "Inhibitor"),
    "INHIBITOR",
    "#ff5577",
    T("여기서 출발하면 사거리 −1", "Range −1 when you move from here"),
    [
      [-1, 0],
      [0, 0],
      [0, 1],
      [1, 1],
    ],
  ],
  [
    T("웜홀", "Wormhole"),
    "WORMHOLE",
    "#b971ff",
    T("들어가면 같은 색 웜홀로 나옴", "Takes you to the wormhole of the same color"),
    [
      [-1, 0],
      [1, 0],
    ],
  ],
];
// Captured from staged runs of the real game; width/height keep the
// panel's measured height right before the images finish loading.
const tutorialShot = (name, width, height, alt) =>
  `<img class="tutorial-shot" src="assets/tutorial/${name}.webp" width="${width}" height="${height}" alt="${alt}">`;
const tutorialScene = (scene, color, name, desc) =>
  `<div class="tutorial-entry tutorial-scene-entry" style="color:${
    color
  }"><canvas data-tutorial-scene='${JSON.stringify(scene)}' aria-hidden="true"></canvas><b>${name}</b><span>${
    desc
  }</span></div>`;
const TUTORIAL_PAGES = [
  {
    title: T("시작 기물", "Starting piece"),
    copy: T(
      "PLAY를 누르면 기물을 고르고, 그 기물로 끝까지 싸웁니다. 다루기 어려운 기물일수록 최종 점수 배율이 큽니다.\n\n2인 모드도 방에서 각자 기물을 고르며, 팀 점수에는 두 기물 배율의 평균이 붙습니다.",
      "Press PLAY, choose a piece and play the whole run as that piece. Harder pieces earn a higher final score multiplier.\n\nIn 2P mode, each player chooses a piece in the room. The team score uses the average of the two multipliers.",
    ),
    visual: `<div class="tutorial-pieces">${START_PIECES.map(
      (option) =>
        `<div class="tutorial-piece"><span>${PieceArt.icon(option.piece)}</span><b>${
          option.name
        }</b><small>×${option.multiplier.toFixed(1)}</small></div>`,
    ).join("")}</div>`,
  },
  {
    title: T("이동과 공격", "Move and attack"),
    copy: T(
      "빛나는 칸 중 한 곳으로 이동합니다. 적이 있는 칸으로 이동하면 공격입니다.\n\n공격했다면 한 번 더 움직이고, 공격하지 않았다면 적의 턴이 시작됩니다.",
      "Move to one of the glowing tiles. Moving onto an enemy attacks it.\n\nIf you attack, you move again. If you don’t, the enemy turn begins.",
    ),
    visual: tutorialShot(
      "move",
      600,
      330,
      T(
        "나이트가 빛나는 칸 중 적이 있는 칸을 공격할 수 있는 장면",
        "A knight with glowing tiles, one of them holding an enemy it can attack",
      ),
    ),
  },
  {
    title: T("적 내구도", "Enemy durability"),
    copy: T(
      "적의 색은 남은 내구도입니다. 빨강은 한 번, 주황은 두 번, 보라는 일곱 번 공격해야 쓰러집니다.\n\n쓰러뜨리지 못해도 공격했다면 턴은 이어집니다.",
      "An enemy’s color shows how much durability it has left. Red takes one hit, orange two and violet seven.\n\nAttacking keeps your turn going, even if the enemy survives.",
    ),
    visual: `<figure class="tutorial-shot-frame">${tutorialShot(
      "durability",
      600,
      170,
      T("내구도 1부터 7까지 색이 다른 적 일곱", "Seven enemies in different colors, durability 1 to 7"),
    )}<figcaption class="tutorial-durability">${COMBO_COLORS.map(
      (color, i) => `<span style="color:${color};left:${(50 + ((i - 3) * 76) / 6).toFixed(2)}%">${i + 1}</span>`,
    ).join("")}</figcaption></figure>`,
  },
  {
    title: T("적 이동 거리", "Enemy movement"),
    copy: T(
      "적은 적의 턴마다 내 쪽으로 한 번 움직입니다. 룩·비숍·퀸은 직선으로 최대 3칸, 나이트는 L자, 폰과 킹은 1칸입니다.\n\n4칸 이상 떨어진 룩·비숍·퀸은 다음 적 턴에 나를 공격하지 못합니다. 점선은 방금 움직인 길입니다.",
      "Each enemy moves toward you once per enemy turn. Rooks, bishops and queens slide up to 3 tiles, knights move in an L, and pawns and kings move 1 tile.\n\nA rook, bishop or queen 4 or more tiles away can’t attack you on the next enemy turn. Dotted lines show the moves they just made.",
    ),
    visual: tutorialShot(
      "enemy-reach",
      600,
      380,
      T(
        "룩·비숍·퀸이 각각 3칸씩 움직인 점선 자국",
        "Dotted lines where a rook, a bishop and a queen each moved 3 tiles",
      ),
    ),
  },
  {
    title: T("적 특성", "Enemy traits"),
    copy: T(
      "적 기물 오른쪽 위의 배지는 특성입니다. 적에 마우스를 올리거나 길게 누르면 설명이 나옵니다.\n\n잔불이 남은 칸에서 턴을 끝내면 다음 적 턴에 폭발합니다.",
      "A badge at the top right of an enemy is its trait. Hover over the enemy or press and hold it to read more.\n\nIf you end your turn on a tile with an ember, it explodes on the next enemy turn.",
    ),
    visual: `${tutorialShot(
      "traits",
      600,
      250,
      T("특성 배지를 단 적 넷과 잔불이 남은 칸", "Four enemies with trait badges and a tile with an ember"),
    )}<div class="tutorial-codex">${Object.entries(EnemyTraits.definitions)
      .map(
        ([id, data]) =>
          `<div class="tutorial-entry"><canvas width="64" height="64" style="width:32px;height:32px;float:right" data-enemy-badge="${
            id
          }" aria-hidden="true"></canvas><b>${data.name}</b><span>${data.desc}</span></div>`,
      )
      .join("")}</div>`,
  },
  {
    title: T("필드 아이템", "Field items"),
    copy: T(
      "적이 움직인 뒤 빈 칸에 가끔 나타나고, 밟으면 효과가 적용됩니다.\n\n보드에는 한 번에 하나만 놓이며, 14턴 안에 밟지 않으면 사라집니다.",
      "Items sometimes appear after the enemies move. Step on one to use it.\n\nOnly one appears at a time. It lasts 14 turns.",
    ),
    visual: `<div class="tutorial-codex tutorial-codex-wide">${TUTORIAL_ITEMS.map(([type, desc]) =>
      tutorialScene(
        { items: [type] },
        FIELD_ITEMS[type].color,
        `${FIELD_ITEMS[type].icon} ${FIELD_ITEMS[type].name}`,
        desc,
      ),
    ).join("")}</div>`,
  },
  {
    title: T("보스 몬스터", "Bosses"),
    copy: T(
      "보스는 청록색으로 빛날 때만 공격할 수 있습니다. 5연속 처치 뒤에 때리면 피해가 2입니다.\n화살표 돌진은 벽이나 적에 부딪히게 하고, SAFE 칸은 금색을 고르면 바로 공격할 수 있습니다.",
      "You can attack a boss only while it glows cyan. After a 5-kill streak, your hit deals 2 damage.\nWhen a boss charges along an arrow, make it hit a wall or another enemy. When SAFE tiles appear, the gold one lets you attack right away.",
    ),
    visual: `<div class="tutorial-boss-compare"><figure class="tutorial-boss-card">${tutorialShot(
      T("boss-locked", "boss-locked-en"),
      300,
      300,
      T("붉게 잠긴 보스", "A locked boss glowing red"),
    )}<figcaption>${T(
      "공격 불가",
      "Can’t attack",
    )}</figcaption></figure><figure class="tutorial-boss-card open">${tutorialShot(
      T("boss-open", "boss-open-en"),
      300,
      300,
      T("청록색으로 열린 보스", "An open boss glowing cyan"),
    )}<figcaption>${T("공격 가능", "Can attack")}</figcaption></figure></div>`,
  },
  {
    title: T("특수 지형", "Special terrain"),
    copy: T(
      "턴이 지날수록 보드 곳곳에 새로 생깁니다. 벽·증폭·감쇠 지대는 여러 칸이 이어진 모양으로 나타납니다.",
      "New terrain appears on the board as turns pass. Walls, amplifiers and inhibitors cover several connected tiles.",
    ),
    visual: `<div class="tutorial-codex">${TUTORIAL_TERRAIN.map(([name, label, color, desc, cells]) =>
      tutorialScene({ terrain: label.toLowerCase(), cells }, color, T(`${name} · ${label}`, name), desc),
    ).join("")}</div>`,
  },
];

// Paints a patch of the real board with the in-game item and terrain
// drawers, so each entry looks the way it does during a run.
function drawTutorialScene(canvas) {
  const scene = JSON.parse(canvas.dataset.tutorialScene);
  const w = canvas.clientWidth || 240;
  const h = canvas.clientHeight || 80;
  const dpr = devicePixelRatio || 1;
  const s = 36;
  const ctx = canvas.getContext("2d");
  const at = (x, y) => ({ x: w / 2 + x * s, y: h / 2 + y * s });
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.scale(dpr, dpr);
  for (let y = -2; y <= 2; y++)
    for (let x = -Math.ceil(w / s / 2) - 1; x <= Math.ceil(w / s / 2) + 1; x++) {
      const q = at(x, y);
      ctx.fillStyle = (x + y) & 1 ? CELL_LIGHT : CELL_DARK;
      ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s);
      ctx.strokeStyle = "#8f9bff12";
      ctx.strokeRect(q.x - s / 2, q.y - s / 2, s, s);
    }
  (scene.cells || []).forEach(([x, y]) =>
    drawTerrainTile({ type: scene.terrain, x, y, pair: 1 }, ctx, at(x, y), s, 0.9),
  );
  (scene.items || []).forEach((type) => drawFieldItem({ type, life: 14 }, ctx, at(0, 0), s, 0.96));
}

let tutorialPage = 0;
// What follows the tutorial, or null when it was opened only to read.
let afterTutorial = null;

function renderTutorial() {
  const page = TUTORIAL_PAGES[tutorialPage];
  ui.tutorialStep.textContent = `${String(tutorialPage + 1).padStart(2, "0")} / ${String(TUTORIAL_PAGES.length).padStart(2, "0")}`;
  ui.tutorialTitle.textContent = page.title;
  ui.tutorialCopy.textContent = page.copy;
  ui.tutorialVisual.innerHTML = page.visual;
  ui.tutorialVisual
    .querySelectorAll("[data-enemy-badge]")
    .forEach((canvas) => EnemyTraitIcons.draw(canvas.getContext("2d"), 32, 32, 56, canvas.dataset.enemyBadge));
  ui.tutorialVisual.querySelectorAll("[data-tutorial-scene]").forEach(drawTutorialScene);
  ui.tutorialPrev.disabled = tutorialPage === 0;
  const lastLabel = afterTutorial ? T("시작하기", "Start") : T("닫기", "Close");
  ui.tutorialNext.textContent = tutorialPage === TUTORIAL_PAGES.length - 1 ? lastLabel : T("다음", "Next");
  ui.tutorialSkip.setAttribute("aria-label", afterTutorial ? T("건너뛰고 시작", "Skip and start") : T("닫기", "Close"));
  ui.tutorialSkip.title = afterTutorial ? T("건너뛰고 시작", "Skip and start") : T("닫기", "Close");
}

// Size the panel to its tallest page so the buttons stay put while paging.
function fitTutorialPanel() {
  const panel = ui.tutorial.querySelector(".tutorial-panel");
  const current = tutorialPage;
  let tallest = 0;
  panel.style.minHeight = "";
  for (tutorialPage = 0; tutorialPage < TUTORIAL_PAGES.length; tutorialPage++) {
    renderTutorial();
    // Content height plus borders, not the box height: max-height caps the box, which hid the overflow.
    tallest = Math.max(tallest, panel.scrollHeight + panel.offsetHeight - panel.clientHeight);
  }
  tutorialPage = current;
  // The panel lives in a zoomed layer, so the window height is measured in its units.
  const room = (innerHeight / uiScale()) * 0.9;
  // scrollHeight is rounded, so one spare pixel keeps the tallest page from growing the panel.
  panel.style.minHeight = `${Math.min(tallest + 1, room)}px`;
  panel.classList.toggle("scrolls", tallest > room);
  renderTutorial();
}

export function openTutorial(next = null) {
  tutorialPage = 0;
  afterTutorial = next;
  ui.tutorial.classList.remove("hidden");
  fitTutorialPanel();
}

function closeTutorial() {
  ui.tutorial.classList.add("hidden");
  if (afterTutorial || tutorialPage === TUTORIAL_PAGES.length - 1)
    localStorage.setItem("its-my-turn-tutorial-seen", "1");
  afterTutorial?.();
}

export function initTutorial() {
  addEventListener("resize", () => {
    if (!ui.tutorial.classList.contains("hidden")) fitTutorialPanel();
  });
  ui.tutorialButton.addEventListener("click", () => openTutorial());
  ui.tutorialPrev.addEventListener("click", () => {
    if (tutorialPage === 0) return;
    tutorialPage--;
    renderTutorial();
  });
  ui.tutorialNext.addEventListener("click", () => {
    if (tutorialPage < TUTORIAL_PAGES.length - 1) {
      tutorialPage++;
      renderTutorial();
    } else closeTutorial();
  });
  ui.tutorialSkip.addEventListener("click", closeTutorial);
}
