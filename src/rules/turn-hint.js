import { state } from "../core/state.js";
import { T, units } from "../core/text.js";
import { BLOOD_OPEN_TURNS, BOSS_CHAIN, BOSS_OPEN_TURNS } from "./bosses.js";

const TERRAIN_NOTICES = {
  wall: T(
    "새 지형: 벽 — 랜덤 장벽을 통과할 수 없고, 장거리 이동도 막습니다.",
    "New terrain: Wall — you can’t move through it or past it.",
  ),
  amplifier: T(
    "새 지형: 증폭 지대 — 랜덤 구역에서 출발하면 사거리가 +1입니다.",
    "New terrain: Amplifier — range +1 when you move from it.",
  ),
  inhibitor: T(
    "새 지형: 감쇠 지대 — 랜덤 구역에서 출발하면 사거리가 −1입니다.",
    "New terrain: Inhibitor — range −1 when you move from it.",
  ),
  wormhole: T(
    "새 지형: 웜홀 — 같은 색의 출구로 이동합니다.",
    "New terrain: Wormhole — it takes you to the exit of the same color.",
  ),
};

function sealedHint(boss) {
  const seals = `${boss.seals}/${boss.sealMax || 4}`;
  return T(
    `${boss.bossName} 봉인 ${seals} — 일반 적을 처치해 봉인을 푸세요.${boss.bossAxis ? " 붉은 선도 피해야 합니다." : ""}`,
    `${boss.bossName} seals ${seals} — kill regular enemies to break them.${boss.bossAxis ? " Avoid the red line too." : ""}`,
  );
}

const sanctuaryHint = (boss) =>
  T(
    `${boss.bossName}의 심판 — SAFE 칸으로 이동해야 살아남습니다. 금색 SAFE 칸에서는 보스를 바로 공격할 수 있습니다.`,
    `${boss.bossName}’s judgement — move to a SAFE tile to survive. From a gold one you can attack the boss right away.`,
  );

function telegraphHint(boss) {
  if (boss.enraged)
    return `${boss.bossName}${T(" RAGE — 두 예고선 밖으로 이동하세요.", " RAGE — move off both warning lines.")}`;
  if (boss.gimmick === "charge")
    return T(
      `${boss.bossName}의 돌진 — 화살표 길에서 벗어나세요. 보스가 벽이나 적에 부딪히면 내구도가 1 줄어듭니다.`,
      `${boss.bossName}’s charge — get out of the arrow’s path. Hitting a wall or an enemy costs the boss 1 durability.`,
    );
  return T(
    `${boss.bossName}의 대각선 돌진 — 붉은 선 밖으로 이동하세요. 지나간 칸은 막힙니다.`,
    `${boss.bossName}’s diagonal charge — move off the red line. The tiles it crosses are blocked.`,
  );
}

function vulnerableHint(boss) {
  const turns = boss.openTurns ?? (boss.gimmick === "blood" ? BLOOD_OPEN_TURNS : BOSS_OPEN_TURNS);
  return T(
    `${boss.bossName} 코어 노출! ${turns === 1 ? "이번 턴이 마지막 기회입니다." : `${turns}턴 안에 보스를 밟으세요.`} ${BOSS_CHAIN}연속 처치 뒤에 때리면 피해가 2입니다.`,
    `${boss.bossName} is open! ${turns === 1 ? "This turn is your last chance." : `Attack it within ${turns} turns.`} After a ${BOSS_CHAIN}-kill streak, your hit deals 2 damage.`,
  );
}

const BOSS_HINTS = {
  sealed: sealedHint,
  sanctuary: sanctuaryHint,
  telegraph: telegraphHint,
  vulnerable: vulnerableHint,
};

// The one thing most worth knowing before this move, most urgent first.
export function playerTurnHint(boss, terrainNotice) {
  if (TERRAIN_NOTICES[terrainNotice]) return TERRAIN_NOTICES[terrainNotice];
  if (state.grace)
    return T(
      `준비 박자 ${state.grace} — 아직은 잡히지 않습니다.`,
      `You can’t be captured for ${units(state.grace, "more turn")}.`,
    );
  if (BOSS_HINTS[boss?.bossPhase]) return BOSS_HINTS[boss.bossPhase](boss);
  if (state.riskBeats)
    return T(
      `위험 계약 ${state.riskBeats}턴 남음 — 특성 적 등장 확률 ×2 · 계약 중 등장한 적 XP ×2 · 점수 ×1.5`,
      `Risky Contract, ${units(state.riskBeats, "turn")} left — trait enemy chance ×2 · new enemies give XP ×2 · Score ×1.5`,
    );
  return T(
    "빛나는 칸을 한 번 선택하세요 — 적을 밟으면 XP를 얻습니다.",
    "Pick a glowing tile — land on an enemy to earn XP.",
  );
}
