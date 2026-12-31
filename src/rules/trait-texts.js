import { T } from "../core/text.js";

// Trait descriptions, written from the same rule the game plays by.
const SHAPES = {
  adjacent: (range) => `주변 ${range}칸의`,
  diagonal: (range) => `대각선 ${range}칸의`,
  cross: (range) => `상하좌우 ${range}칸의`,
  forward: (range) => `이동 방향 직선 ${range}칸의`,
  fork: () => "L자로 떨어진",
  forkCross: () => "L자로 떨어졌거나 상하좌우로 붙은",
  ring: (range) => `정확히 ${range}칸 떨어진`,
  fan: (range) => `이동 방향 전방 부채꼴 ${range}칸의`,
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
        `${chain}${condition}직접 처치 시 ${SHAPES[rule.shape](rule.range)} ${rule.weakest ? "내구도가 낮은 " : ""}일반 적 최대 ${rule.maxTargets}기에게 ${rule.damage || 1}피해${rule.cooldown ? ` · 재사용 대기 ${rule.cooldown}턴` : ""}`,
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
  fork: T("L자로 떨어진 적", "a knight’s move away"),
  forkCross: T("L자·상하좌우", "knight + cross tiles"),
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

export { describe, brief, CHANGES };
