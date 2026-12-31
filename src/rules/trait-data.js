import { T } from "../core/text.js";

// Every trait, mastery and synergy with its values. What they do is in the other trait files.
const SLOT_LIMIT = 6;
const MAX_LEVEL = 5;

const MASTERIES = Object.freeze({
  shockwave: {
    name: T("초신성", "Supernova"),
    requiredXp: 110,
    desc: T(
      "보조 타격이 강해지고 주변을 더 넓게 휩쓸어냅니다.",
      "The strike hits harder and reaches further around you.",
    ),
  },
  diagonalBurst: {
    name: T("빛의 창", "Spear of Light"),
    requiredXp: 110,
    desc: T("대각선 파동이 강해지고 더 먼 칸까지 닿습니다.", "The diagonal burst hits harder and reaches further."),
  },
  longStride: {
    name: T("거인의 보폭", "Giant’s Stride"),
    requiredXp: 180,
    desc: T("기본 사거리가 한 칸 더 늘어납니다.", "Base range grows one more step."),
  },
  royalStep: {
    name: T("제왕의 행진", "Emperor’s March"),
    requiredXp: 180,
    desc: T("상하좌우 이동 거리가 한 칸 더 늘어납니다.", "Orthogonal range grows one more step."),
  },
  magnet: {
    name: T("극성 폭풍", "Polar Storm"),
    requiredXp: 110,
    desc: T(
      "충격이 강해지고 더 넓은 범위의 약한 적을 더 많이 때립니다.",
      "The shock hits harder, reaches further and hits more weak enemies.",
    ),
  },
  chainSpark: {
    name: T("전장의 통찰", "Battle Wisdom"),
    requiredXp: 100,
    desc: T("직접 처치 2회마다 XP 3을 얻습니다.", "Gain 3 XP every 2 direct kills."),
  },
  echoBlade: {
    name: T("메아리 칼날", "Resounding Edge"),
    requiredXp: 110,
    desc: T("전방 검격이 강해지고 더 많은 적을 때립니다.", "The forward slash hits harder and hits more enemies."),
  },
  fork: {
    name: T("기사의 심판", "Knight’s Judgement"),
    requiredXp: 110,
    desc: T(
      "나이트 착지점에 강한 연쇄 타격을 남깁니다.",
      "Strikes a knight’s move away hit harder and hit more enemies.",
    ),
  },
  crossCheck: {
    name: T("십자 심판", "Cross Judgement"),
    requiredXp: 110,
    desc: T("직선 판정이 강해지고 더 먼 칸까지 닿습니다.", "The cross strike hits harder and reaches further."),
  },
  slipstream: {
    name: T("무영보", "Shadowless Step"),
    requiredXp: 48,
    desc: T("탈출 재사용 대기시간이 2턴으로 줄어듭니다.", "The escape cooldown drops to 2 turns."),
  },
  astralCrown: {
    name: T("궤도 폭격", "Orbital Strike"),
    requiredXp: 110,
    desc: T("외곽 고리가 3피해의 광역 타격으로 진화합니다.", "The outer ring becomes a 3-damage area strike."),
  },
  echoMonarch: {
    name: T("폭풍의 칼날", "Storm Blade"),
    requiredXp: 110,
    desc: T("전방 부채꼴이 강해지고 넓어집니다.", "The forward fan hits harder and reaches further."),
  },
  circuitSovereign: {
    name: T("교차 섬멸", "Annihilation"),
    requiredXp: 110,
    desc: T("교차 포크가 3피해의 광역 타격으로 진화합니다.", "The crossfire becomes a 3-damage area strike."),
  },
  // Two-player traits master from Lv. 3: one shared six-slot set rarely reaches Lv. 5.
  // Their mastery XP counts what the trait itself did: kills for strikes,
  // held enemies for pin, saves for guard, uses for swaps.
  tether: {
    name: T("사슬 번개", "Chain Lightning"),
    level: 3,
    requiredXp: 40,
    desc: T(
      "연결선이 더 길어지고 더 많은 적에게 2피해를 줍니다.",
      "The tether grows longer and deals 2 damage to more enemies.",
    ),
  },
  resonance: {
    name: T("공명 폭발", "Resonant Blast"),
    level: 3,
    requiredXp: 40,
    desc: T(
      "동료 주변 파동이 넓어지고 2피해를 줍니다.",
      "The wave around your partner grows wider and deals 2 damage.",
    ),
  },
  pincer: {
    name: T("포위 섬멸", "Total Encirclement"),
    level: 3,
    requiredXp: 40,
    desc: T("협공 범위가 넓어지고 2피해를 줍니다.", "The pincer area grows wider and deals 2 damage."),
  },
  rally: {
    name: T("전군 집결", "Full Muster"),
    level: 3,
    requiredXp: 60,
    desc: T(
      "더 먼 동료에게서도 힘을 얻고 사거리가 1 더 늘어납니다.",
      "Works with your partner further away and adds 1 more range.",
    ),
  },
  join: {
    name: T("순간 합류", "Instant Join"),
    level: 3,
    requiredXp: 6,
    desc: T("합류 재사용 대기가 1턴으로 줄어듭니다.", "The Join cooldown drops to 1 turn."),
  },
  pin: {
    name: T("결박", "Shackle"),
    level: 3,
    requiredXp: 75,
    desc: T(
      "더 먼 거리에서 핀을 걸고, 줄 양옆에 붙은 적도 묶습니다.",
      "Pins from further away and also holds enemies right beside the line.",
    ),
  },
  guard: {
    name: T("불굴의 수호", "Unbreakable Guard"),
    level: 3,
    requiredXp: 2,
    desc: T(
      "더 먼 동료도 지키고 재사용 대기가 3턴으로 줄어듭니다.",
      "Protects from further away, and the cooldown drops to 3 turns.",
    ),
  },
  castling: {
    name: T("왕의 교대", "King’s Exchange"),
    level: 3,
    requiredXp: 5,
    desc: T("캐슬링 재사용 대기가 3턴으로 줄어듭니다.", "The Castling cooldown drops to 3 turns."),
  },
  relay: {
    name: T("질주 계주", "Sprint Relay"),
    level: 3,
    requiredXp: 30,
    desc: T("동료의 강화 이동이 더 길고 강해집니다.", "Your partner’s range boost gets stronger and lasts longer."),
  },
});
// What mastery does to each two-player rule.
const COOP_MASTERY = Object.freeze({
  tether: (rule) => ({ ...rule, reach: rule.reach + 2, targets: rule.targets + 2, damage: 2 }),
  resonance: (rule) => ({ ...rule, range: rule.range + 1, targets: rule.targets + 2, damage: 2 }),
  pincer: (rule) => ({ ...rule, reach: rule.reach + 2, range: rule.range + 1, targets: rule.targets + 2, damage: 2 }),
  rally: (rule) => ({ ...rule, reach: rule.reach + 4, bonus: rule.bonus + 1 }),
  join: (rule) => ({ ...rule, cooldown: 1 }),
  pin: (rule) => ({ ...rule, reach: rule.reach + 3, width: 1 }),
  guard: (rule) => ({ ...rule, reach: rule.reach + 2, cooldown: 3 }),
  castling: (rule) => ({ ...rule, cooldown: 3 }),
  relay: (rule) => ({ ...rule, boost: rule.boost + 1, moves: rule.moves + 2 }),
});
const SYNERGIES = Object.freeze([
  Object.freeze({
    id: "prismaticImpact",
    name: T("무지개 충격", "Prismatic Impact"),
    recipe: Object.freeze(["shockwave", "diagonalBurst"]),
    desc: T("긴 이동 뒤 십자 파동", "Kills after a long move send out a cross-shaped wave"),
    color: "#d66efd",
    fx: "cross",
    rule: Object.freeze({ shape: "cross", range: 2, maxTargets: 3, cooldown: 3, minDistance: 2 }),
  }),
  Object.freeze({
    id: "forkedEcho",
    name: T("갈라진 잔향", "Forked Echo"),
    recipe: Object.freeze(["echoBlade", "fork"]),
    desc: T("전방 부채꼴 잔향", "Kills send an echo in a fan ahead"),
    color: "#67e8f9",
    fx: "echo",
    rule: Object.freeze({ shape: "fan", range: 2, maxTargets: 2, cooldown: 2 }),
  }),
  Object.freeze({
    id: "arcCircuit",
    name: T("연쇄 방전", "Arc Circuit"),
    recipe: Object.freeze(["magnet", "chainSpark"]),
    desc: T("주변 연쇄 충격", "Kills chain a shock to nearby enemies"),
    color: "#facc15",
    fx: "magnet",
    rule: Object.freeze({ shape: "adjacent", range: 2, maxTargets: 2, cooldown: 3 }),
  }),
  Object.freeze({
    id: "royalVector",
    name: T("왕의 진군", "Royal Advance"),
    recipe: Object.freeze(["longStride", "royalStep"]),
    desc: T("기본 사거리 +1", "Base range +1"),
    color: "#86efac",
    movement: Object.freeze({ stride: 1 }),
  }),
  Object.freeze({
    id: "eclipse",
    name: T("일식", "Eclipse"),
    recipe: Object.freeze(["astralCrown", "echoMonarch"]),
    desc: T("넓어진 외곽 고리", "Kills hit a wider outer ring"),
    color: "#818cf8",
    fx: "shockwave",
    rule: Object.freeze({ shape: "ring", range: 3, maxTargets: 4, cooldown: 4 }),
  }),
  // Two-player synergies have no solo rule; coopRule, coopStrikes and the co-op runtime apply them.
  Object.freeze({
    id: "chainPrison",
    name: T("사슬 감옥", "Chain Prison"),
    recipe: Object.freeze(["tether", "pin"]),
    desc: T(
      "핀 거리가 연결선 거리만큼 늘고, 직접 처치 시 핀에 묶인 적 최대 4기에게 2피해",
      "Pin reaches as far as Tether, and direct kills deal 2 damage to up to 4 pinned enemies",
    ),
    color: "#fca5a5",
  }),
  Object.freeze({
    id: "encircle",
    name: T("포위망", "Encirclement"),
    recipe: Object.freeze(["pincer", "resonance"]),
    desc: T(
      "직접 처치 시 나와 동료 양쪽에서 2칸 안에 있는 적 최대 4기에게 2피해",
      "Direct kills deal 2 damage to up to 4 regular enemies within 2 tiles of both you and your partner",
    ),
    color: "#fb923c",
  }),
  Object.freeze({
    id: "warHorn",
    name: T("진군 나팔", "War Horn"),
    recipe: Object.freeze(["rally", "relay"]),
    desc: T("집결 거리 2배 · 릴레이 사거리 +1", "Rally distance ×2 · Relay range +1"),
    color: "#bef264",
  }),
  Object.freeze({
    id: "ironShift",
    name: T("철벽 교대", "Iron Shift"),
    recipe: Object.freeze(["guard", "castling"]),
    desc: T(
      "수호 거리 +2 · 수호가 발동하면 캐슬링을 바로 다시 쓸 수 있음",
      "Guard distance +2 · When Guard triggers, Castling is ready again",
    ),
    color: "#93c5fd",
  }),
  Object.freeze({
    id: "escortJoin",
    name: T("호위 합류", "Escort"),
    recipe: Object.freeze(["join", "guard"]),
    desc: T(
      "합류 재사용 대기 −1 · 합류하면 수호를 바로 다시 쓸 수 있음",
      "Join cooldown −1 turn · After you Join, Guard is ready again",
    ),
    color: "#c4b5fd",
  }),
]);

// Four utility traits and nine attack patterns. Sparse attack upgrades alternate
// target capacity and reach; utility upgrades change XP cadence, escape cooldown, or movement.
const DEFINITIONS = [
  [
    "shockwave",
    "✦",
    T("충격파", "Shockwave"),
    "attack",
    { shape: "adjacent", range: 1, targets: 1, minDistance: 2, fx: "shockwave" },
  ],
  [
    "diagonalBurst",
    "✧",
    T("대각 파동", "Diagonal Burst"),
    "attack",
    { shape: "diagonal", range: [1, 1, 2, 2, 2], targets: [1, 2, 2, 3, 4], fx: "echo" },
  ],
  ["longStride", "↔", T("큰 걸음", "Long Stride"), "movement", { stride: [1, 1, 2, 2, 2], royal: [0, 1, 1, 2, 3] }],
  ["royalStep", "♚", T("왕의 걸음", "Royal Step"), "movement", { stride: [0, 1, 1, 2, 2], royal: [1, 1, 2, 2, 3] }],
  [
    "magnet",
    "✹",
    T("자력 충격", "Magnet Shock"),
    "attack",
    { shape: "adjacent", range: 1, targets: 1, weakest: true, fx: "magnet" },
  ],
  ["chainSpark", "⚡", T("연쇄의 깨달음", "Chain Insight"), "xp", { every: [8, 6, 5, 4, 3], xp: 1 }],
  [
    "echoBlade",
    "➤",
    T("잔향검", "Echo Blade"),
    "attack",
    { shape: "forward", range: [2, 2, 3, 3, 4], targets: [1, 2, 2, 3, 3], fx: "echo" },
  ],
  ["fork", "♞", T("기사의 일격", "Knight’s Strike"), "attack", { shape: "fork", range: 2, targets: 1, fx: "fork" }],
  [
    "crossCheck",
    "✚",
    T("십자 타격", "Cross Strike"),
    "attack",
    { shape: "cross", range: [1, 1, 2, 2, 2], targets: [1, 2, 2, 3, 4], fx: "cross" },
  ],
  ["slipstream", "〰", T("바람걸음", "Slipstream"), "escape", { cooldown: [8, 7, 6, 5, 4] }],
  [
    "astralCrown",
    "✺",
    T("고리 타격", "Ring Strike"),
    "attack",
    { shape: "ring", range: 2, targets: 1, minChain: 3, cooldown: 2, fx: "shockwave" },
  ],
  [
    "echoMonarch",
    "✺",
    T("부채날", "Fan Blade"),
    "attack",
    { shape: "fan", range: 3, targets: 1, cooldown: 1, fx: "echo" },
  ],
  [
    "circuitSovereign",
    "✺",
    T("교차 타격", "Crossfire"),
    "attack",
    { shape: "forkCross", range: 2, targets: 1, minChain: 2, cooldown: 1, fx: "fork" },
  ],
];
// Two-player traits replace the solo catalog in co-op. Every one needs the ally:
// its position, its turn, or its presence nearby. Values are per level.
const COOP_DEFINITIONS = [
  ["tether", "⟷", T("연결선", "Tether"), "coop", { coop: "tether", reach: [5, 6, 7, 8, 9], targets: [2, 2, 3, 3, 4] }],
  [
    "resonance",
    "◎",
    T("공명 파동", "Resonance"),
    "coop",
    { coop: "resonance", range: [1, 2, 2, 2, 3], targets: [2, 2, 3, 4, 5] },
  ],
  [
    "pincer",
    "⚔",
    T("협공 일격", "Pincer"),
    "coop",
    { coop: "pincer", reach: [4, 4, 5, 5, 6], range: [1, 1, 2, 2, 2], targets: [1, 2, 2, 3, 4] },
  ],
  ["rally", "⇶", T("집결", "Rally"), "coop", { coop: "rally", reach: [4, 5, 6, 8, 10], bonus: [1, 1, 2, 2, 2] }],
  ["join", "⤳", T("합류", "Join"), "coop", { coop: "join", cooldown: [6, 5, 4, 3, 2] }],
  ["pin", "⊗", T("핀", "Pin"), "coop", { coop: "pin", reach: [3, 4, 5, 6, 8] }],
  ["guard", "⛨", T("수호", "Guard"), "coop", { coop: "guard", reach: [2, 2, 3, 3, 4], cooldown: [12, 10, 9, 8, 6] }],
  ["castling", "⇄", T("캐슬링", "Castling"), "coop", { coop: "castling", cooldown: [10, 9, 8, 7, 6] }],
  ["relay", "➶", T("릴레이", "Relay"), "coop", { coop: "relay", boost: [1, 1, 2, 2, 2], moves: [1, 2, 2, 3, 4] }],
];

export { SLOT_LIMIT, MAX_LEVEL, MASTERIES, COOP_MASTERY, SYNERGIES, DEFINITIONS, COOP_DEFINITIONS };
