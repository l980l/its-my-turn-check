import { T } from "../core/text.js";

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
const SHAPES = {
  adjacent: "주변",
  diagonal: "대각선",
  cross: "상하좌우",
  forward: "이동 방향 직선",
  fork: "나이트 위치",
  forkCross: "나이트 위치와 인접 상하좌우",
  ring: "바깥 고리",
  fan: "이동 방향 전방 부채꼴",
};
// English: where the shape hits, as the end of a sentence. The knight shapes have one fixed distance, so they need no range.
const unit = (n, noun) => (n === 1 ? noun : `${noun}s`);
const count = (n, noun) => `${n} ${unit(n, noun)}`;
const enemyCount = (n) => (n === 1 ? "1 regular enemy" : `up to ${n} regular enemies`);
const SHAPES_EN = {
  adjacent: (range) => `within ${count(range, "tile")}`,
  diagonal: (range) => `within ${count(range, "tile")} diagonally`,
  cross: (range) => `within ${count(range, "tile")} orthogonally`,
  forward: (range) => `in a ${range}-tile line along your move direction`,
  fork: () => "a knight’s move away",
  forkCross: () => "a knight’s move away or orthogonally adjacent",
  ring: (range) => `exactly ${count(range, "tile")} away`,
  fan: (range) => `in a ${range}-tile fan facing your move direction`,
};

function levelOf(id, levels) {
  const value = Number(levels && levels[id]);
  return Number.isInteger(value) && value >= 1 && value <= MAX_LEVEL ? value : 1;
}

const atIndex = (value, index) => (Array.isArray(value) ? value[index] : value);

// What mastery adds to an attack trait.
function masterAttack(rule, id) {
  const eased = Object.fromEntries(
    ["cooldown", "minChain", "minDistance"].filter((key) => rule[key]).map((key) => [key, Math.max(0, rule[key] - 1)]),
  );
  return {
    ...rule,
    ...eased,
    range: Math.min(4, rule.range + 1),
    maxTargets: Math.min(8, rule.maxTargets + 2),
    damage: ["astralCrown", "circuitSovereign"].includes(id) ? 3 : 2,
  };
}

function masterMovement(rule, id) {
  if (id === "longStride") return { ...rule, stride: Math.min(4, rule.stride + 1) };
  return { ...rule, royal: Math.min(4, rule.royal + 1), ...(id === "royalStep" ? { directDamage: 2 } : {}) };
}

// How each kind of trait turns its base values into the rule of one level.
const GROWTH = {
  attack(base, index, mastered, id) {
    const maxTargets = Array.isArray(base.targets) ? base.targets[index] : base.targets + index;
    const rule = { ...base, range: atIndex(base.range, index), maxTargets, damage: 1 };
    return mastered ? masterAttack(rule, id) : rule;
  },
  coop(base, index, mastered, id) {
    const rule = Object.fromEntries(Object.entries(base).map(([key, value]) => [key, atIndex(value, index)]));
    return mastered ? COOP_MASTERY[id](rule) : rule;
  },
  xp: (base, index, mastered) => (mastered ? { xpEvery: 2, xp: 3 } : { xpEvery: base.every[index], xp: base.xp }),
  escape: (base, index, mastered) => ({ escape: mastered ? 2 : base.cooldown[index] }),
  movement(base, index, mastered, id) {
    const rule = { stride: base.stride ? base.stride[index] : 0, royal: base.royal ? base.royal[index] : 0 };
    return mastered ? masterMovement(rule, id) : rule;
  },
};
const freezeRule = (growth, base, level, mastered = false, id = "") =>
  Object.freeze((GROWTH[growth] || GROWTH.movement)(base, level - 1, mastered, id));
const COOP_TEXTS = {
  tether: (rule) =>
    T(
      `직접 처치 시 동료가 ${rule.reach}칸 안에 있으면 나와 동료 사이 일직선 위의 일반 적 최대 ${rule.targets}기에게 ${rule.damage || 1}피해`,
      `With your partner within ${count(rule.reach, "tile")}, direct kills deal ${rule.damage || 1} damage to ${enemyCount(rule.targets)} on the line between you`,
    ),
  resonance: (rule) =>
    T(
      `직접 처치 시 동료 주변 ${rule.range}칸의 일반 적 최대 ${rule.targets}기에게 ${rule.damage || 1}피해`,
      `Direct kills deal ${rule.damage || 1} damage to ${enemyCount(rule.targets)} within ${count(rule.range, "tile")} of your partner`,
    ),
  pincer: (rule) =>
    T(
      `동료가 ${rule.reach}칸 안에 있을 때 직접 처치하면 내 주변 ${rule.range}칸의 일반 적 최대 ${rule.targets}기에게 ${rule.damage || 1}피해`,
      `With your partner within ${count(rule.reach, "tile")}, direct kills deal ${rule.damage || 1} damage to ${enemyCount(rule.targets)} within ${count(rule.range, "tile")} of you`,
    ),
  rally: (rule) =>
    T(
      `동료가 ${rule.reach}칸 안에 있으면 기본 사거리 +${rule.bonus} (나이트는 긴 L자 추가)`,
      `With your partner within ${count(rule.reach, "tile")}, base range +${rule.bonus} (knights gain a longer L move)`,
    ),
  join: (rule) =>
    T(
      `이동 대신 동료 옆 빈칸으로 바로 이동 · 재사용 대기 ${rule.cooldown}턴`,
      `Instead of moving, jump to an empty tile next to your partner · ${rule.cooldown}-turn cooldown`,
    ),
  pin: (rule) =>
    T(
      `동료와 가로·세로·대각선으로 ${rule.reach}칸 안에 나란히 서면 그 사이${rule.width ? "와 양옆" : "에 끼인"} 일반 적은 적 턴에 움직이지 못함`,
      `Line up with your partner within ${count(rule.reach, "tile")}, orthogonally or diagonally, and regular enemies between you${rule.width ? " or right beside the line" : ""} can’t move on the enemy turn`,
    ),
  guard: (rule) =>
    T(
      `동료가 ${rule.reach}칸 안에 있을 때 적에게 잡히면 동료가 그 적을 되잡고 살아남음 · 재사용 대기 ${rule.cooldown}턴`,
      `If you’re captured with your partner within ${count(rule.reach, "tile")}, your partner captures that enemy and you survive · ${rule.cooldown}-turn cooldown`,
    ),
  castling: (rule) =>
    T(
      `이동 대신 동료 칸을 눌러 동료와 자리를 바꿈 · 재사용 대기 ${rule.cooldown}턴`,
      `Instead of moving, select your partner’s tile to swap places · ${rule.cooldown}-turn cooldown`,
    ),
  relay: (rule) =>
    T(
      `직접 처치 시 동료의 다음 이동 ${rule.moves}회 동안 사거리 +${rule.boost}`,
      `After a direct kill, your partner gets +${rule.boost} range for their next ${rule.moves === 1 ? "move" : `${rule.moves} moves`}`,
    ),
};

function travelText(rule) {
  if (rule.minDistance) return `${rule.minDistance}칸 이상 이동해 `;
  return rule.maxDistance ? `${rule.maxDistance}칸 이동해 ` : "";
}

function describe(rule) {
  if (rule.coop) return COOP_TEXTS[rule.coop](rule);
  const parts = [];
  if (rule.stride)
    parts.push(
      T(
        `기본 사거리 +${rule.stride} (나이트는 긴 L자 추가)`,
        `Base range +${rule.stride} (knights gain a longer L move)`,
      ),
    );
  if (rule.royal) parts.push(T(`상하좌우 이동 거리 +${rule.royal}`, `Orthogonal range +${rule.royal}`));
  if (rule.shape) {
    const condition = travelText(rule);
    const chain = rule.minChain ? `연속 처치 ${rule.minChain}회부터, ` : "";
    parts.push(
      T(
        `${chain}${condition}직접 처치 시 ${SHAPES[rule.shape]} ${rule.range}칸의 ${rule.weakest ? "내구도가 낮은 " : ""}일반 적 최대 ${rule.maxTargets}기에게 ${rule.damage || 1}피해${rule.cooldown ? ` · 재사용 대기 ${rule.cooldown}턴` : ""}`,
        `${rule.minChain > 1 ? `At a ${rule.minChain}-kill streak or higher, direct` : "Direct"} kills${rule.minDistance > 1 ? ` from ${rule.minDistance}+ tiles away` : ""} deal ${rule.damage || 1} damage to ${enemyCount(rule.maxTargets)} ${SHAPES_EN[rule.shape](rule.range)}${rule.weakest ? ", lowest durability first" : ""}${rule.cooldown ? ` · ${rule.cooldown}-turn cooldown` : ""}`,
      ),
    );
  }
  if (rule.xpEvery)
    parts.push(
      T(`직접 처치 ${rule.xpEvery}회마다 XP +${rule.xp}`, `+${rule.xp} XP every ${count(rule.xpEvery, "direct kill")}`),
    );
  if (rule.escape)
    parts.push(
      T(
        `직접 처치 후 비공격 이동을 1회 더 허용 · 전체 탈출 효과 공유 재사용 대기 ${rule.escape}턴`,
        `After a direct kill, your next move without an attack doesn’t end your turn · ${rule.escape}-turn cooldown (shared by all escape effects)`,
      ),
    );
  return parts.join(" / ");
}

// One line for a reward card, so three choices compare at a glance: what the trait does,
// made from the same rule as desc. Counts, ranges and cooldowns stay in desc.
const SHAPE_BRIEFS = {
  adjacent: T("주변", "nearby enemies"),
  diagonal: T("대각선", "diagonal enemies"),
  cross: T("상하좌우", "up/down/left/right"),
  forward: T("전방 직선", "straight ahead"),
  fork: T("나이트 칸", "a knight’s move away"),
  forkCross: T("나이트·십자", "knight + cross tiles"),
  ring: T("바깥 고리", "an outer ring"),
  fan: T("전방 부채꼴", "a fan ahead"),
};
const COOP_BRIEFS = {
  tether: () => T("처치 시 동료와 나 사이 타격", "Kills hit enemies between you two"),
  resonance: () => T("처치 시 동료 주변 타격", "Kills hit enemies near your partner"),
  pincer: () => T("동료 근처에서 처치 시 주변 타격", "Kills near your partner hit around you"),
  rally: (rule) =>
    T(`동료 근처에서 기본 사거리\u00a0+${rule.bonus}`, `Base range\u00a0+${rule.bonus} near your partner`),
  join: () => T("동료 옆 빈칸으로 바로 이동", "Jump to a tile next to your partner"),
  pin: () => T("동료와 사이에 낀 적 묶기", "Pin enemies between you two"),
  guard: () => T("잡혀도 동료가 되잡아 생존", "If captured, your partner saves you"),
  castling: () => T("동료와 자리 바꾸기", "Swap places with your partner"),
  relay: (rule) => T(`처치 시 동료 사거리\u00a0+${rule.boost}`, `Kills give your partner +${rule.boost}\u00a0range`),
};

// When a strike trait fires, in Korean and in English.
function briefTrigger(rule) {
  const when = rule.minChain ? `연속 처치 ${rule.minChain}회부터 ` : `${travelText(rule)}처치 시 `;
  if (rule.minChain > 1) return [when, `${rule.minChain}+\u00a0kill streak: hit`];
  if (rule.minDistance > 1) return [when, `Kills from ${rule.minDistance}+\u00a0tiles hit`];
  return [when, "Kills also hit"];
}

function brief(rule) {
  if (rule.coop) return COOP_BRIEFS[rule.coop](rule);
  const parts = [];
  if (rule.stride) parts.push(T(`기본 사거리\u00a0+${rule.stride}`, `Base range\u00a0+${rule.stride}`));
  if (rule.royal) parts.push(T(`상하좌우 이동\u00a0+${rule.royal}`, `Orthogonal range\u00a0+${rule.royal}`));
  if (rule.shape) {
    const [when, whenEn] = briefTrigger(rule);
    parts.push(
      T(
        `${when}${SHAPE_BRIEFS[rule.shape]} ${rule.weakest ? "약한 적 " : ""}타격`,
        `${whenEn} ${rule.weakest ? "weak " : ""}${SHAPE_BRIEFS[rule.shape]}`,
      ),
    );
  }
  if (rule.xpEvery)
    parts.push(
      T(`처치 ${rule.xpEvery}회마다 XP\u00a0+${rule.xp}`, `+${rule.xp}\u00a0XP every ${rule.xpEvery}\u00a0kills`),
    );
  if (rule.escape) parts.push(T("처치 후 비공격 이동 1회\u00a0더", "After a kill, moving won’t end your\u00a0turn"));
  return parts.join(" · ");
}

// What an upgrade changes, for the reward card ("최대 1 → 2기"). One phrase per rule value
// that differs; a value missing here would drop silently, so a test walks every level.
// No-break spaces keep "2 → 3" and "+1" on one line on narrow cards.
const arrow = (a, b) => `${a}\u00a0→\u00a0${b}`;
const CHANGES = {
  maxTargets: (a, b) => T(`최대 ${arrow(a, b)}기`, `Targets ${arrow(a, b)}`),
  targets: (a, b) => T(`최대 ${arrow(a, b)}기`, `Targets ${arrow(a, b)}`),
  range: (a, b) => T(`범위 ${arrow(a, b)}칸`, `Hit range ${arrow(a, b)}\u00a0${unit(b, "tile")}`),
  reach: (a, b) => T(`동료 거리 ${arrow(a, b)}칸`, `Partner within ${arrow(a, b)}\u00a0${unit(b, "tile")}`),
  cooldown: (a, b) => T(`재사용 대기 ${arrow(a, b)}턴`, `Cooldown ${arrow(a, b)}\u00a0${unit(b, "turn")}`),
  escape: (a, b) => T(`재사용 대기 ${arrow(a, b)}턴`, `Cooldown ${arrow(a, b)}\u00a0${unit(b, "turn")}`),
  xpEvery: (a, b) => T(`처치 ${arrow(a, b)}회마다 XP`, `XP every ${arrow(a, b)}\u00a0${unit(b, "kill")}`),
  xp: (a, b) => `XP +${arrow(a, `+${b}`)}`,
  damage: (a, b) => T(`피해 ${arrow(a, b)}`, `Damage ${arrow(a, b)}`),
  stride: (a, b) =>
    a
      ? T(`기본 사거리 +${arrow(a, `+${b}`)}`, `Base range +${arrow(a, `+${b}`)}`)
      : T(`기본 사거리\u00a0+${b} 추가`, `Adds base range\u00a0+${b}`),
  royal: (a, b) =>
    a
      ? T(`상하좌우 이동 +${arrow(a, `+${b}`)}`, `Orthogonal range +${arrow(a, `+${b}`)}`)
      : T(`상하좌우 이동\u00a0+${b} 추가`, `Adds orthogonal range\u00a0+${b}`),
  bonus: (a, b) => T(`사거리 +${arrow(a, `+${b}`)}`, `Range +${arrow(a, `+${b}`)}`),
  boost: (a, b) => T(`동료 사거리 +${arrow(a, `+${b}`)}`, `Partner range +${arrow(a, `+${b}`)}`),
  moves: (a, b) => T(`동료 이동 ${arrow(a, b)}회`, `Boosted moves ${arrow(a, b)}`),
  width: () => T("양옆 적도 묶음", "Also pins beside the line"),
};
const define = ([id, icon, name, growth, base]) => {
  const rule = freezeRule(growth, base, 1, false, id);
  return Object.freeze({ id, icon, name, growth, base: Object.freeze({ ...base }), rule, desc: describe(rule) });
};
const traits = DEFINITIONS.map(define);
const coopTraits = COOP_DEFINITIONS.map(define);
const byId = Object.freeze(Object.fromEntries([...traits, ...coopTraits].map((trait) => [trait.id, trait])));

function makeLevel(trait, level, mastered) {
  const mastery = MASTERIES[trait.id] || { name: trait.name, desc: "" };
  const rule = freezeRule(trait.growth, trait.base, level, mastered, trait.id);
  return Object.freeze({
    id: trait.id,
    icon: trait.icon,
    name: mastered ? mastery.name : trait.name,
    masterName: mastery.name,
    mastered,
    level,
    rule,
    desc: mastered
      ? `${T("달인", "Mastered")} · ${mastery.desc}${rule.directDamage ? T(" / 직접 공격 2피해 (보스는 1피해)", " / Direct attacks deal 2 damage (1 to bosses)") : ""} / ${describe(rule)}`
      : describe(rule),
    brief: brief(rule),
  });
}

const levelCache = Object.freeze(
  Object.fromEntries(
    [...traits, ...coopTraits].map((trait) => [
      trait.id,
      Object.freeze(
        Array.from({ length: MAX_LEVEL }, (_, index) =>
          Object.freeze([makeLevel(trait, index + 1, false), makeLevel(trait, index + 1, true)]),
        ),
      ),
    ]),
  ),
);

function atLevel(id, level = 1, mastered = false) {
  const trait = byId[id];
  if (!trait) throw new Error(`unknown trait id: ${id}`);
  const normalized = Number.isInteger(level) && level >= 1 && level <= MAX_LEVEL ? level : 1;
  return levelCache[trait.id][normalized - 1][mastered ? 1 : 0];
}

// "" when the two levels play the same.
function changeNote(id, from, to) {
  const before = atLevel(id, from).rule;
  const after = atLevel(id, to).rule;
  return Object.keys(CHANGES)
    .filter((key) => before[key] !== after[key])
    .map((key) => CHANGES[key](before[key] || 0, after[key] || 0))
    .join(" · ");
}

function requireInventory(inventory) {
  if (!Array.isArray(inventory)) throw new TypeError("inventory must be an array of trait ids");
  if (new Set(inventory).size !== inventory.length) throw new Error("inventory cannot contain duplicate trait ids");
  for (const id of inventory) if (!byId[id]) throw new Error(`unknown trait id: ${id}`);
}

const earnedXp = (xp, id) => (Number.isInteger(xp?.[id]) && xp[id] >= 0 ? xp[id] : 0);

function checkMasteries(player) {
  const inventory = Array.isArray(player?.traits) ? player.traits : [];
  requireInventory(inventory);
  const unlocked = inventory.filter((id) => {
    const mastery = MASTERIES[id];
    return (
      mastery &&
      !masteredOf(id, player.mastered) &&
      levelOf(id, player.traitLevels) >= (mastery.level || MAX_LEVEL) &&
      earnedXp(player.traitXp, id) >= mastery.requiredXp
    );
  });
  if (unlocked.length) player.mastered ||= {};
  for (const id of unlocked) player.mastered[id] = true;
  return unlocked;
}

function creditMastery(player, credits) {
  const inventory = Array.isArray(player?.traits) ? player.traits : [];
  requireInventory(inventory);
  const listed = credits && typeof credits === "object" && !Array.isArray(credits) ? Object.entries(credits) : [];
  const valid = listed.filter(([id, count]) => inventory.includes(id) && Number.isInteger(count) && count > 0);
  if (valid.length) player.traitXp ||= {};
  for (const [id, count] of valid) player.traitXp[id] = earnedXp(player.traitXp, id) + count;
  return checkMasteries(player);
}

function masteredOf(id, mastered) {
  return Boolean(mastered && mastered[id]);
}

function activeSynergies(inventory) {
  requireInventory(inventory);
  const owned = new Set(inventory);
  return SYNERGIES.filter((synergy) => synergy.recipe.every((id) => owned.has(id)));
}

function movement(inventory, levels = {}, mastered = {}) {
  requireInventory(inventory);
  const result = inventory.reduce(
    (result, id) => {
      const rule = atLevel(id, levelOf(id, levels), masteredOf(id, mastered)).rule;
      return { stride: Math.max(result.stride, rule.stride || 0), royal: Math.max(result.royal, rule.royal || 0) };
    },
    { stride: 0, royal: 0 },
  );
  if (activeSynergies(inventory).some((synergy) => synergy.id === "royalVector"))
    result.stride = Math.min(4, result.stride + 1);
  return result;
}

const isFork = ({ x, y }) => Math.abs(x * y) === 2;
const isAhead = ({ x, y, dx, dy }) => x * dx + y * dy > 0;
// Which cells each shape covers. x, y: from the piece to the enemy; dx, dy: the way the piece moved.
const SHAPE_COVERS = {
  adjacent: () => true,
  diagonal: ({ x, y }) => Math.abs(x) === Math.abs(y),
  cross: ({ x, y }) => x === 0 || y === 0,
  fork: isFork,
  forkCross: (at) => isFork(at) || Math.abs(at.x) + Math.abs(at.y) === 1,
  ring: ({ reach, range }) => reach === range,
  forward: (at) => at.x * at.dy === at.y * at.dx && isAhead(at),
  fan: (at) => isAhead(at) && Math.abs(at.x * at.dy - at.y * at.dx) <= at.x * at.dx + at.y * at.dy,
};
const chebyshev = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

function covers(rule, from, enemy, heading) {
  const reach = chebyshev(enemy, from);
  if (!reach || reach > rule.range) return false;
  return SHAPE_COVERS[rule.shape]({ x: enemy.x - from.x, y: enemy.y - from.y, ...heading, reach, range: rule.range });
}

function clearLine(from, to, isWall) {
  if (!isWall) return true;
  let x = from.x;
  let y = from.y;
  const dx = Math.abs(to.x - x);
  const dy = Math.abs(to.y - y);
  const sx = Math.sign(to.x - x);
  const sy = Math.sign(to.y - y);
  let error = dx - dy;
  while (x !== to.x || y !== to.y) {
    const twice = error * 2;
    if (twice > -dy) {
      error -= dy;
      x += sx;
    }
    if (twice < dx) {
      error += dx;
      y += sy;
    }
    if (isWall(x, y)) return false;
  }
  return true;
}

function targetsForRule(rule, context, heading, used) {
  // A knight's jump goes over walls; it only cannot land in one.
  const jumps = rule.shape === "fork" || rule.shape === "forkCross";
  const reachable = (enemy) =>
    jumps ? !context.isWall?.(enemy.x, enemy.y) : clearLine(context.to, enemy, context.isWall);
  return context.enemies
    .filter((enemy) => !enemy.boss && !used.has(enemy) && covers(rule, context.to, enemy, heading) && reachable(enemy))
    .sort(
      (a, b) =>
        (rule.weakest ? (a.hp || 1) - (b.hp || 1) : 0) ||
        chebyshev(a, context.to) - chebyshev(b, context.to) ||
        a.x - b.x ||
        a.y - b.y,
    )
    .slice(0, rule.maxTargets);
}

function canTrigger(rule, context, memory, cooldownId, distance) {
  return (
    rule.shape &&
    (memory.cooldowns[cooldownId] || 0) <= context.wave &&
    distance >= (rule.minDistance || 0) &&
    distance <= (rule.maxDistance || Infinity) &&
    context.chain >= (rule.minChain || 0)
  );
}

function resolve(inventory, context, memory, levels = {}, mastered = {}) {
  requireInventory(inventory);
  const result = { targets: [], xp: 0, fx: [], activated: [] };
  if (!context.directKill) return result;
  memory.cooldowns ||= {};
  const heading = {
    dx: Math.sign(context.to.x - context.from.x),
    dy: Math.sign(context.to.y - context.from.y),
  };
  const distance = chebyshev(context.to, context.from);
  const used = new Set();
  // Fires one rule if it can, on enemies no earlier rule has hit.
  const strike = (rule, cooldownId, fx) => {
    if (!canTrigger(rule, context, memory, cooldownId, distance)) return;
    const targets = targetsForRule(rule, context, heading, used);
    if (!targets.length) return;
    targets.forEach((enemy) => used.add(enemy));
    result.targets.push(...targets);
    result.fx.push({ ...fx, targets });
    result.activated.push(fx.id);
    memory.cooldowns[cooldownId] = context.wave + (rule.cooldown || 0);
  };
  for (const id of inventory) {
    const isMastered = masteredOf(id, mastered);
    const { rule } = atLevel(id, levelOf(id, levels), isMastered);
    if (rule.escape) memory.escapeReady = true;
    if (rule.xpEvery && context.directKills % rule.xpEvery === 0) {
      result.xp = Math.max(result.xp, rule.xp);
      result.activated.push(id);
    }
    strike(rule, id, { id, type: rule.fx, damage: rule.damage || 1, ...(isMastered ? { style: "master" } : {}) });
  }
  for (const { id, rule, fx, recipe } of activeSynergies(inventory))
    if (rule) strike(rule, `synergy:${id}`, { id: recipe[0], type: fx, damage: 1, style: "synergy", synergy: id });
  result.activated = [...new Set(result.activated)];
  return result;
}

function escape(inventory, wave, memory, levels = {}, mastered = {}) {
  requireInventory(inventory);
  const cooldowns = inventory
    .map((id) => atLevel(id, levelOf(id, levels), masteredOf(id, mastered)).rule.escape)
    .filter(Boolean);
  if (!cooldowns.length || !memory.escapeReady || (memory.nextEscapeWave || 0) > wave) return false;
  memory.escapeReady = false;
  memory.nextEscapeWave = wave + Math.min(...cooldowns);
  return true;
}

function shuffled(items, random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

// Co-op shared traits. The coop rule of the owned trait of that kind, with its
// mastery and any two-player synergy applied, or null.
function coopRule(inventory, levels, kind, mastered = {}) {
  const id = inventory.find((owned) => byId[owned]?.base.coop === kind);
  if (!id) return null;
  const rule = atLevel(id, levelOf(id, levels), masteredOf(id, mastered)).rule;
  const owned = new Set(inventory);
  const has = (synergy) => SYNERGIES.find((entry) => entry.id === synergy).recipe.every((part) => owned.has(part));
  if (kind === "rally" && has("warHorn")) return { ...rule, reach: rule.reach * 2 };
  if (kind === "relay" && has("warHorn")) return { ...rule, boost: rule.boost + 1 };
  if (kind === "guard" && has("ironShift")) return { ...rule, reach: rule.reach + 2 };
  if (kind === "join" && has("escortJoin")) return { ...rule, cooldown: Math.max(1, rule.cooldown - 1) };
  if (kind === "pin" && has("chainPrison"))
    return { ...rule, reach: Math.max(rule.reach, coopRule(inventory, levels, "tether", mastered).reach) };
  return rule;
}

function hasSynergy(inventory, id) {
  return activeSynergies(inventory).some((synergy) => synergy.id === id);
}

// Is the enemy on the line from a to b, or close enough for the tether to touch it?
function isBetween(enemy, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const length = Math.hypot(vx, vy);
  const ex = enemy.x - a.x;
  const ey = enemy.y - a.y;
  const along = (ex * vx + ey * vy) / (length * length);
  return along > 0 && along < 1 && Math.abs(ex * vy - ey * vx) / length <= 0.6;
}

// Direct-kill strikes that originate from the ally (resonance) or the line
// between both players (tether). Callers apply damage; bosses are excluded.
function coopStrikes(inventory, levels, { me, ally, enemies, mastered = {} }) {
  requireInventory(inventory);
  const fx = [];
  if (!ally) return fx;
  const used = new Set();
  const apart = chebyshev(me, ally);
  // Hits the nearest of these enemies that no earlier strike has hit.
  const strike = (list, limit, effect) => {
    const targets = list
      .filter((enemy) => !enemy.boss && !used.has(enemy))
      .sort((a, b) => chebyshev(a, me) - chebyshev(b, me) || a.x - b.x || a.y - b.y)
      .slice(0, limit);
    targets.forEach((enemy) => used.add(enemy));
    if (targets.length) fx.push({ from: me, ...effect, targets });
  };
  const near = (center, range) =>
    enemies.filter((enemy) => chebyshev(enemy, center) >= 1 && chebyshev(enemy, center) <= range);

  if (hasSynergy(inventory, "chainPrison"))
    strike(pinned(inventory, levels, me, ally, enemies, mastered), 4, {
      id: "tether",
      type: "tether",
      damage: 2,
      synergy: "chainPrison",
    });
  const tether = coopRule(inventory, levels, "tether", mastered);
  if (tether && apart >= 2 && apart <= tether.reach)
    strike(
      enemies.filter((enemy) => isBetween(enemy, me, ally)),
      tether.targets,
      { id: "tether", type: "tether", damage: tether.damage || 1 },
    );
  const pincer = coopRule(inventory, levels, "pincer", mastered);
  if (pincer && apart <= pincer.reach)
    strike(near(me, pincer.range), pincer.targets, { id: "pincer", type: "shockwave", damage: pincer.damage || 1 });
  const resonance = coopRule(inventory, levels, "resonance", mastered);
  if (resonance)
    strike(near(ally, resonance.range), resonance.targets, {
      id: "resonance",
      type: "shockwave",
      from: ally,
      damage: resonance.damage || 1,
    });
  if (hasSynergy(inventory, "encircle")) {
    const aroundAlly = near(ally, 2);
    strike(
      near(me, 2).filter((enemy) => aroundAlly.includes(enemy)),
      4,
      { id: "pincer", type: "shockwave", damage: 2, synergy: "encircle" },
    );
  }
  return fx;
}

// Enemies strictly between two aligned players within the pin reach (and,
// once mastered, those right beside that line).
function pinned(inventory, levels, a, b, enemies, mastered = {}) {
  const pin = coopRule(inventory, levels, "pin", mastered);
  if (!pin || !a || !b) return [];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const span = Math.max(Math.abs(dx), Math.abs(dy));
  if (span < 2 || span > pin.reach || !(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) return [];
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  const cells = new Set();
  const width = pin.width || 0;
  for (let step = 1; step < span; step++)
    for (let ox = -width; ox <= width; ox++)
      for (let oy = -width; oy <= width; oy++) cells.add(`${a.x + sx * step + ox},${a.y + sy * step + oy}`);
  cells.delete(`${a.x},${a.y}`);
  cells.delete(`${b.x},${b.y}`);
  return enemies.filter((enemy) => !enemy.boss && cells.has(`${enemy.x},${enemy.y}`));
}

// A catalog name, or an explicit id list (used by balance ablations).
const CATALOGS = { solo: traits, coop: coopTraits, mixed: [...traits, ...coopTraits] };
const catalogOf = (catalog) =>
  Array.isArray(catalog)
    ? CATALOGS.mixed.filter((trait) => catalog.includes(trait.id))
    : CATALOGS[catalog] || CATALOGS.solo;

function offer(random = Math.random, inventory = [], levels = {}, previous = [], catalog = "solo") {
  requireInventory(inventory);
  const owned = new Set(inventory);
  const pool =
    inventory.length < SLOT_LIMIT
      ? catalogOf(catalog)
          .filter((trait) => !owned.has(trait.id))
          .map((trait) => atLevel(trait.id, 1))
      : inventory.filter((id) => levelOf(id, levels) < MAX_LEVEL).map((id) => atLevel(id, levelOf(id, levels) + 1));
  if (!pool.length) return [];
  const prior = new Set(previous.map((candidate) => (typeof candidate === "string" ? candidate : candidate.id)));
  const fresh = shuffled(
    pool.filter((trait) => !prior.has(trait.id)),
    random,
  );
  const repeated = shuffled(
    pool.filter((trait) => prior.has(trait.id)),
    random,
  );
  return [...fresh, ...repeated].slice(0, Math.min(3, pool.length));
}

Object.freeze(traits);
Object.freeze(coopTraits);
export const RULE_VERSION = "v0.19.5";
export {
  SLOT_LIMIT,
  MAX_LEVEL,
  MASTERIES,
  SYNERGIES,
  traits,
  coopTraits,
  catalogOf,
  byId,
  coopRule,
  hasSynergy,
  coopStrikes,
  pinned,
  atLevel,
  changeNote,
  checkMasteries,
  creditMastery,
  activeSynergies,
  movement,
  resolve,
  escape,
  offer,
};
