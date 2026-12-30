import { moment, type Clips } from "./clips.ts";
import { C, Cutter, type Film, type Label } from "./film.ts";

export const URL_TEXT = "l980l.github.io/its-my-turn-check";
const LV: [string, string] = ["Lv. 1", "Lv. 5"];
const trait = (name: string, line: string, color = C.cyan): Label => ({ name, line, color, badge: LV });

/** What each mastered trait does, in a few words. The full text is in src/rules/traits.js. */
export const MASTER_NOTE: Record<string, string> = {
  shockwave: "주변을 더 넓게 휩쓸어요",
  diagonalBurst: "대각선으로 더 멀리 닿아요",
  magnet: "약한 적을 더 세게 공격해요",
  echoBlade: "앞으로 더 멀리 베어요",
  fork: "나이트 칸을 더 세게 공격해요",
  crossCheck: "상하좌우로 더 멀리 닿아요",
  astralCrown: "바깥 고리에 피해 3을 줘요",
  echoMonarch: "부채꼴이 더 넓어져요",
  circuitSovereign: "나이트 칸과 상하좌우에 피해 3을 줘요",
  longStride: "기본 사거리가 더 늘어요",
  royalStep: "상하좌우로 더 멀리 가요",
  slipstream: "2턴마다 한 번 더 움직여요",
  chainSpark: "두 번 잡을 때마다 경험치 +3",
  tether: "연결선이 길어지고 피해 2를 줘요",
  resonance: "동료 주변을 더 넓게 공격해요",
  pincer: "내 주변을 더 넓게 공격해요",
  rally: "동료가 더 멀리 있어도 돼요",
  join: "1턴마다 합류할 수 있어요",
  pin: "줄 옆에 붙은 적도 묶어요",
  guard: "더 멀리 있는 동료도 지켜요",
  castling: "3턴마다 자리를 바꿀 수 있어요",
  relay: "동료가 더 멀리 움직여요",
};

export function features(clips: Clips): Film {
  const f = new Cutter(clips);
  const chapter = (
    id: string,
    title: string,
    sub: string,
    piece: string,
    color: string,
    song?: string,
    enter: "slash" | "tiles" = "slash",
  ) => {
    // A new song builds up under the card and drops with the first shot.
    f.chapter = id;
    if (song) f.song(song, 8);
    f.add("chapter", 8, () => [], { title, sub, piece, color, enter, bgm: song ? "full" : "low" });
  };

  // 여는 화면
  f.song("board", 16);
  f.hit("bleed", "late-build", 8, { pick: /^strike4/ });
  f.hit("bleed", "boss-queen", 4, { align: 0.6 });
  f.hit("bleed", "coop-master-tether", 4);
  f.add("title", 16, () => [], { enter: "flash" });
  f.one("cinema", "menu", { max: 8, cues: [{ text: "체스 기물로 싸우는 턴제 생존 게임" }] });

  // 기본 플레이
  chapter("basic", "BASICS", "기본 플레이", "pawn", C.cyan);
  f.one("cinema", "piece-select", {
    max: 9,
    push: { zoom: 1.55, in: "open", out: "pick" },
    cues: [{ text: "시작할 기물을 골라요" }, { text: "약한 기물일수록 점수 배율이 높아요" }],
  });
  f.turns("accordion", ["piece-queen", "piece-rook", "piece-bishop", "piece-knight", "piece-king"], {
    min: 4,
    max: 6,
    enter: "tiles",
    color: C.gold,
    labels: [
      { name: "퀸", line: "8방향 3칸 · 점수 ×1.0", piece: "queen" },
      { name: "룩", line: "상하좌우 3칸 · 점수 ×1.5", piece: "rook" },
      { name: "비숍", line: "대각선 3칸, 위로 1칸 · 점수 ×1.5", piece: "bishop" },
      { name: "나이트", line: "L자 이동 · 점수 ×1.5", piece: "knight" },
      { name: "킹", line: "8방향 1칸 · 점수 ×2.0", piece: "king" },
    ],
  });
  f.one("cinema", "turn-cycle", {
    max: 12,
    enter: "slash",
    cues: [
      { text: "적이 먼저 움직여요" },
      { text: "그다음 내 차례예요", mark: "my turn" },
      { text: "점선은 적이 움직인 경로예요" },
    ],
  });
  f.one("board", "chain", {
    max: 11,
    enter: "flash",
    color: C.pink,
    title: "처치하면 한\u00a0번\u00a0더",
    cues: [{ text: "적을 잡을 때마다 한 번 더 움직여요" }, { text: "계속 잡으면 턴이 안 끝나요" }],
  });
  f.one("cinema", "levelup", {
    max: 14,
    color: C.gold,
    push: { zoom: 1.22, in: "levelup", out: "pick" },
    cues: [{ text: "경험치가 차면 레벨업" }, { text: "카드 세 장 중 하나를 골라요", mark: "^levelup" }],
  });
  f.one("bleed", "play-early", { min: 10, max: 14, rate: 1.7, enter: "slash", title: "실제 플레이 · 초반" });

  // 특성
  chapter("traits", "TRAITS", "특성", "knight", C.pink, "duo", "tiles");
  f.one("cinema", "cards", {
    max: 13,
    color: C.pink,
    push: { zoom: 1.22, in: "levelup|open", out: "pick" },
    cues: [
      { text: "레벨업하면 특성 카드가 세 장 나와요" },
      { text: "돋보기를 누르면 자세한 설명이 나와요", mark: "detail" },
      { text: "리롤로 카드를 다시 뽑을 수 있어요", mark: "reroll" },
    ],
  });
  f.turns("accordion", ["trait-shockwave", "trait-crossCheck", "trait-diagonalBurst"], {
    max: 8,
    enter: "slash",
    labels: [
      trait("충격파", "두 칸 이상 움직여 잡으면 주변도 공격해요"),
      trait("십자 타격", "잡으면 상하좌우도 공격해요", C.gold),
      trait("대각 파동", "잡으면 대각선도 공격해요", C.pink),
    ],
  });
  f.one("board", "trait-magnet", {
    max: 9,
    enter: "flash",
    color: C.pink,
    title: "자력 충격",
    labels: [trait("자력 충격", "")],
    cues: [{ text: "주변의 약한 적부터 공격해요" }],
  });
  f.one("board", "trait-fork", {
    max: 9,
    flip: true,
    color: C.cyan,
    title: "기사의 일격",
    labels: [trait("기사의 일격", "")],
    cues: [{ text: "나이트가 갈 수 있는 칸도 공격해요" }],
  });
  f.turns("accordion", ["trait-echoBlade", "trait-echoMonarch", "trait-astralCrown"], {
    max: 8,
    enter: "tiles",
    labels: [
      trait("잔향검", "움직인 방향으로 직선 공격해요", C.cyan),
      trait("부채날", "움직인 방향으로 부채꼴 공격해요", C.pink),
      trait("고리 타격", "3연속 처치부터 바깥쪽 칸도 공격해요", C.gold),
    ],
  });
  f.one("board", "trait-circuitSovereign", {
    max: 9,
    enter: "flash",
    color: C.gold,
    title: "교차 타격",
    labels: [trait("교차 타격", "")],
    cues: [{ text: "2연속 처치부터 나이트 칸과 상하좌우를 공격해요" }],
  });
  f.together("split", ["trait-longStride", "trait-royalStep"], {
    max: 11,
    enter: "slash",
    labels: [trait("큰 걸음", "기본 사거리가 늘어요"), trait("왕의 걸음", "상하좌우로 더 멀리 가요", C.gold)],
  });
  f.together("split", ["trait-slipstream", "trait-chainSpark"], {
    max: 11,
    enter: "cut",
    flip: true,
    labels: [
      trait("바람걸음", "잡은 뒤 한 번 더 움직일 수 있어요", C.pink),
      trait("연쇄의 깨달음", "여러 번 잡으면 경험치를 더 받아요", C.cyan),
    ],
  });

  // 시너지·달인
  chapter("growth", "SYNERGY", "시너지와 특성 진화", "queen", C.gold, "climb");
  const SYN: [string, string, string, string, string][] = [
    ["prismaticImpact", "무지개 충격", "충격파", "대각 파동", "#d66efd"],
    ["forkedEcho", "갈라진 잔향", "잔향검", "기사의 일격", "#67e8f9"],
    ["arcCircuit", "연쇄 방전", "자력 충격", "연쇄의 깨달음", "#facc15"],
    ["royalVector", "왕의 진군", "큰 걸음", "왕의 걸음", "#86efac"],
    ["eclipse", "일식", "고리 타격", "부채날", "#a5b0ff"],
  ];
  SYN.forEach(([id, name, a, b, color], i) =>
    f.one("formula", "syn-" + id, {
      min: 4,
      max: 6,
      color,
      title: name,
      sub: `${a}+${b}`,
      enter: i ? (i % 2 ? "cut" : "flash") : "tiles",
      flip: i % 2 === 1,
    }),
  );
  f.one("cinema", "evolve", {
    near: 1.3,
    max: 10,
    color: C.gold,
    enter: "slash",
    cues: [{ text: "Lv. 5에서 특성 경험치를 다 채우면" }, { text: "달인 특성이 돼요", mark: "evolve|master|mastery" }],
  });
  const MASTER: [string, string, string][] = [
    ["shockwave", "초신성", "충격파"],
    ["diagonalBurst", "빛의 창", "대각 파동"],
    ["magnet", "극성 폭풍", "자력 충격"],
    ["echoBlade", "메아리 칼날", "잔향검"],
    ["fork", "기사의 심판", "기사의 일격"],
    ["crossCheck", "십자 심판", "십자 타격"],
    ["astralCrown", "궤도 폭격", "고리 타격"],
    ["echoMonarch", "폭풍의 칼날", "부채날"],
    ["circuitSovereign", "교차 섬멸", "교차 타격"],
  ];
  MASTER.forEach(([id, name, base], i) =>
    f.hit("deck", "master-" + id, 8, {
      color: [C.gold, C.cyan, C.pink][i % 3],
      title: name,
      sub: `${base} 달인`,
      note: MASTER_NOTE[id],
      kind: "달인 특성",
      flip: i % 2 === 1,
      step: i,
      steps: 9,
      enter: i ? "cut" : "flash",
    }),
  );
  f.together("grid", ["master-longStride", "master-royalStep", "master-slipstream", "master-chainSpark"], {
    max: 10,
    enter: "tiles",
    labels: [
      { name: "거인의 보폭", note: MASTER_NOTE.longStride },
      { name: "제왕의 행진", note: MASTER_NOTE.royalStep, color: C.gold },
      { name: "무영보", note: MASTER_NOTE.slipstream, color: C.pink },
      { name: "전장의 통찰", note: MASTER_NOTE.chainSpark },
    ],
  });
  f.one("bleed", "late-build", { max: 14, enter: "flash", color: C.gold, title: "완성된 빌드" });

  // 적과 특성 적
  chapter("enemies", "ENEMIES", "적과 특성 적", "bishop", C.red, "boss", "tiles");
  f.one("cinema", "enemy-pieces", {
    max: 13,
    color: C.red,
    cues: [{ text: "적도 체스 규칙대로 움직여요" }, { text: "색을 보면 남은 내구도를 알 수 있어요" }],
  });
  f.one("board", "enemy-guardian", {
    min: 5,
    max: 11,
    enter: "slash",
    color: "#55e6e0",
    title: "수호",
    sub: "특성 적",
    cues: [{ text: "주변 적은 특성 공격이 안 통해요" }, { text: "수호 적을 먼저 잡으면 돼요" }],
  });
  f.one("board", "enemy-ember", {
    max: 11,
    flip: true,
    color: "#ff9f43",
    title: "잔불",
    sub: "특성 적",
    cues: [{ text: "잡은 자리가 다음 적 턴에 터져요" }, { text: "터지기 전에 피해야 해요" }],
  });
  f.together("split", ["enemy-healer", "enemy-split"], {
    max: 11,
    enter: "tiles",
    labels: [
      { name: "치유", line: "주변 적을 회복시켜요", color: "#6ee787" },
      { name: "분열", line: "잡으면 폰 둘로 갈라져요", color: "#c084fc" },
    ],
  });

  // 보스
  chapter("boss", "BOSS", "30턴마다 보스", "rook", C.red);
  type Part = [text: string, mark: RegExp, beats: number, last?: boolean];
  const BOSS: [string, string, string, string, Part[]][] = [
    [
      "rook",
      "IRON ROOK",
      "rook",
      "#ff4d6d",
      [
        ["화살표 방향으로 돌진해요", /^telegraph1/, 3],
        ["다른 적에 부딪히면 보스도 다쳐요", /^(open|hit)1/, 3],
        ["내구도를 다 깎으면 처치!", /^kill/, 3, true],
      ],
    ],
    [
      "bloodQueen",
      "BLOOD QUEEN",
      "queen",
      "#ff3b5c",
      [
        ["처음엔 봉인 상태라 공격이 안 통해요", /^seal/, 3],
        ["적 넷을 잡으면 봉인이 풀려요", /^seal2/, 3],
        ["풀린 동안에는 매 턴 때릴 수 있어요", /^hit1/, 3],
      ],
    ],
    [
      "bishop",
      "VOID BISHOP",
      "bishop",
      "#c084fc",
      [
        ["대각선으로 돌진해요", /^telegraph1/, 3],
        ["지나간 칸은 한동안 막혀요", /^(open|hit)1/, 3],
        ["한 번 더 피하고 처치!", /^kill/, 3, true],
      ],
    ],
    [
      "checkmateBishop",
      "CHECKMATE BISHOP",
      "bishop",
      "#53f0e4",
      [
        ["SAFE 칸으로 가야 살아요", /^telegraph1/, 3],
        ["금색 칸에 서면 바로 때릴 수 있어요", /^(open|hit)1/, 3],
        ["SAFE 칸은 갈수록 줄어들어요", /^telegraph2/, 3],
      ],
    ],
    [
      "queen",
      "CROWN QUEEN",
      "queen",
      "#ffd166",
      [
        ["봉인되면 적부터 잡아야 해요", /^seal/, 4],
        ["공격을 다 넘기고 처치!", /^kill/, 3, true],
      ],
    ],
  ];
  BOSS.forEach(([id, name, piece, color, parts], i) => {
    f.add("boss", 8, () => [], {
      title: name,
      piece,
      color,
      enter: "flash",
      flip: i % 2 === 1,
      bgm: "low",
      step: i,
      steps: 5,
    });
    if (id === "queen")
      f.one("cinema", "boss-queen-patterns", {
        min: 8,
        max: 10,
        color,
        title: name,
        cues: [{ text: "앞의 네 보스 공격을 차례로 써요" }],
      });
    f.parts(
      "cinema",
      "boss-" + id,
      parts.map(([text, mark, beats, last]) => ({ text, mark, beats, last, cueLead: last ? 1.6 : 0.3 })),
      { color, title: name, near: 1.3 },
    );
  });

  // 아이템과 지형
  chapter("items", "ITEMS", "아이템과 지형", "king", C.gold, "board", "tiles");
  const ITEM: [string, string, string, string][] = [
    ["aegis", "KING'S AEGIS", "적 턴 두 번 동안 무적이에요", C.cyan],
    ["stride", "LONG STRIDE RUNE", "이동 세 번 동안 사거리 +2", C.pink],
    ["necklace", "SILVER NECKLACE", "적을 안 잡고 움직여도 두 번까지 턴이 유지돼요", "#dfe6ff"],
    ["judgement", "JUDGEMENT", "모든 적에게 피해 1을 줘요", C.red],
    ["chest", "TREASURE CHEST", "현재 턴 × 100점을 받아요", C.gold],
  ];
  ITEM.forEach(([id, name, text, color], i) =>
    f.one("board", "item-" + id, {
      min: 4,
      max: 7,
      color,
      title: name,
      cues: [{ text }],
      flip: i % 2 === 1,
      step: i,
      steps: 5,
      enter: i ? "cut" : "slash",
    }),
  );
  f.together("grid", ["terrain-wall", "terrain-amplifier", "terrain-inhibitor", "terrain-wormhole"], {
    min: 5,
    max: 12,
    enter: "tiles",
    labels: [
      { name: "벽", line: "지나갈 수 없어요", color: "#dfe6ff" },
      { name: "증폭 지대", line: "사거리 +1", color: C.cyan },
      { name: "감쇠 지대", line: "사거리 −1", color: C.red },
      { name: "웜홀", line: "같은 색 웜홀로 이동해요", color: C.pink },
    ],
  });

  // 위험한 계약
  chapter("risk", "RISK", "위험한 계약", "queen", C.pink);
  f.one("cinema", "risk", {
    min: 9,
    max: 14,
    color: C.pink,
    push: { zoom: 1.7, in: "offer", out: "accept" },
    cues: [
      { text: "20턴마다 계약을 고를 수 있어요" },
      { text: "수락하면 특성 적이 나올 확률이 2배", mark: "accept", lead: 1.6 },
      { text: "대신 경험치 2배, 점수 1.5배" },
    ],
  });
  f.one("bleed", "play-mid", {
    min: 10,
    max: 14,
    rate: 1.7,
    enter: "slash",
    color: C.pink,
    title: "실제 플레이 · 중반",
  });

  // 2인 모드
  chapter("coop", "CO-OP", "2인 모드", "knight", "#5dff9b", "duo", "tiles");
  const G = "#5dff9b",
    duo = (id: string, texts: string[], max = 12) =>
      f.one("duo", id, { max, min: 5, color: G, cues: texts.map((text) => ({ text })), rate: 1.6, enter: "cut" });
  duo("coop-lobby", ["방을 만들고 초대 코드를 보내요", "친구가 코드를 입력하면 들어와요"], 14);
  duo("coop-pick", ["기물은 각자 골라요", "둘 다 준비를 누르면 시작해요"]);
  duo("coop-play", ["한 보드에서 번갈아 움직여요", "점수는 팀 점수로 합쳐져요"], 16);
  duo("coop-hint", ["동료 차례에 이동할 칸을 추천할 수 있어요"]);
  duo("coop-reward", ["보상 카드도 추천할 수 있어요"]);
  duo("coop-vote", ["계약은 둘 다 수락해야 시작돼요"]);
  duo("coop-chat", ["게임 중에 채팅할 수 있어요"]);
  const ct = (name: string, line: string, color = G): Label => ({ name, line, color });
  f.turns("tabs", ["coop-trait-tether", "coop-trait-resonance", "coop-trait-pincer"], {
    min: 4,
    max: 7,
    color: G,
    enter: "tiles",
    labels: [
      ct("연결선", "나와 동료 사이의 적을 공격해요"),
      ct("공명 파동", "내가 잡으면 동료 주변 적도 공격해요", C.cyan),
      ct("협공 일격", "동료가 가까우면 내 주변 적도 공격해요", C.gold),
    ],
  });
  f.turns("tabs", ["coop-trait-rally", "coop-trait-join", "coop-trait-pin"], {
    min: 4,
    max: 7,
    color: G,
    enter: "slash",
    labels: [
      ct("집결", "동료가 가까우면 사거리가 늘어요", C.gold),
      ct("합류", "동료 옆으로 바로 이동해요"),
      ct("핀", "둘 사이에 낀 적은 못 움직여요", C.pink),
    ],
  });
  f.song("climb", 0);
  f.turns("tabs", ["coop-trait-guard", "coop-trait-castling", "coop-trait-relay"], {
    min: 4,
    max: 7,
    color: G,
    enter: "tiles",
    labels: [
      ct("수호", "내가 잡히면 동료가 그 적을 잡고 살려요", C.cyan),
      ct("캐슬링", "동료와 자리를 바꿔요", C.pink),
      ct("릴레이", "내가 잡으면 동료 사거리가 늘어요"),
    ],
  });
  const CSYN: [string, string, string, string, string][] = [
    ["chainPrison", "사슬 감옥", "연결선", "핀", "#fca5a5"],
    ["encircle", "포위망", "협공 일격", "공명 파동", "#fb923c"],
    ["warHorn", "진군 나팔", "집결", "릴레이", "#bef264"],
    ["ironShift", "철벽 교대", "수호", "캐슬링", "#93c5fd"],
    ["escortJoin", "호위 합류", "합류", "수호", "#c4b5fd"],
  ];
  CSYN.forEach(([id, name, a, b, color], i) =>
    f.one("formula", "coop-syn-" + id, {
      min: 4,
      max: 6,
      color,
      title: name,
      sub: `${a}+${b}`,
      enter: i ? "cut" : "flash",
      flip: i % 2 === 1,
    }),
  );
  const CM: [string, string, string][] = [
    ["tether", "사슬 번개", "연결선"],
    ["resonance", "공명 폭발", "공명 파동"],
    ["pincer", "포위 섬멸", "협공 일격"],
    ["rally", "전군 집결", "집결"],
    ["join", "순간 합류", "합류"],
    ["pin", "결박", "핀"],
    ["guard", "불굴의 수호", "수호"],
    ["castling", "왕의 교대", "캐슬링"],
    ["relay", "질주 계주", "릴레이"],
  ];
  CM.forEach(([id, name, base], i) =>
    f.hit("band", "coop-master-" + id, 8, {
      color: [C.gold, G, C.pink][i % 3],
      title: name,
      sub: `${base} 달인`,
      note: MASTER_NOTE[id],
      kind: "달인 특성",
      flip: i % 2 === 1,
      step: i,
      steps: 9,
      enter: i ? "cut" : "slash",
    }),
  );
  f.one("duo", "coop-revive", {
    max: 14,
    color: G,
    enter: "tiles",
    cues: [{ text: "동료가 죽으면" }, { text: "레벨업 보상으로 부활시킬 수 있어요", mark: "levelup" }],
  });
  // Only the player who stayed: the other screen goes its own way once it is cut off.
  f.one("tilt", "coop-disconnect", {
    tall: true,
    max: 11,
    tail: 2.5,
    rate: 1.6,
    color: G,
    title: "연결 끊김",
    cues: [{ text: "동료 연결이 끊겨도 계속할 수 있어요" }, { text: "AUTO가 대신 움직여요", mark: "^auto", lead: 0.5 }],
  });
  f.one("duo", "coop-result", {
    max: 12,
    tail: 4,
    rate: 1.6,
    color: G,
    enter: "slash",
    cues: [{ text: "점수는 팀 점수로 기록돼요" }, { text: "죽기 전 10수를 다시 볼 수 있어요", mark: "^replay" }],
  });

  // 끝과 메뉴
  chapter("menus", "GAME OVER", "게임 오버와 메뉴", "king", C.cyan, "board");
  f.one("cinema", "checkmate", { max: 9, color: C.red, bgm: "low", cues: [{ text: "적에게 잡히면 게임 오버예요" }] });
  f.one("cinema", "rewind", { max: 11, enter: "tiles", cues: [{ text: "죽기 전 5수를 다시 볼 수 있어요" }] });
  f.one("tilt", "result", {
    tall: true,
    max: 9,
    enter: "slash",
    color: C.gold,
    title: "결과",
    cues: [{ text: "순위에 들면 이름과 소감을 남길 수 있어요" }],
  });
  f.one("tilt", "ranking", {
    tall: true,
    look: { x: 0.5, y: 0.3, zoom: 1.3 },
    max: 9,
    flip: true,
    color: C.gold,
    title: "랭킹",
    cues: [{ text: "종합, 기물별, 2인 랭킹이 따로 있어요" }],
  });
  f.one("tilt", "codex", {
    tall: true,
    look: { x: 0.5, y: 0.5, zoom: 1.28 },
    max: 10,
    enter: "slash",
    color: C.pink,
    title: "특성 도감",
    cues: [{ text: "특성 효과를 레벨별로 볼 수 있어요" }],
  });
  f.one("tilt", "howto", {
    tall: true,
    look: { x: 0.5, y: 0.4, zoom: 1.2 },
    max: 9,
    flip: true,
    title: "HOW TO PLAY",
    cues: [{ text: "게임 규칙을 그림으로 볼 수 있어요" }],
  });
  f.one("tilt", "tooltip", {
    tall: true,
    max: 14,
    rate: 1.6,
    visit: {
      zoom: 1.75,
      spots: [
        { mark: "enemy", x: 0.34, y: 0.62 },
        { mark: "boss", x: 0.74, y: 0.52 },
        { mark: "item", x: 0.68, y: 0.74 },
        { mark: "terrain", x: 0.44, y: 0.74 },
      ],
    },
    enter: "slash",
    color: C.red,
    title: "정보 보기",
    cues: [{ text: "마우스를 올리면 설명이 나와요" }],
  });
  f.one("tilt", "settings", {
    look: { x: 1, y: 1, zoom: 2.45 },
    max: 13,
    rate: 1.6,
    flip: true,
    title: "게임 설정",
    cues: [{ text: "배경음악을 고를 수 있어요" }, { text: "음량과 화면 크기도 바꿀 수 있어요", mark: "^bgm" }],
  });

  // 여러 기기
  chapter("devices", "ANYWHERE", "PC와 모바일", "pawn", C.cyan, "climb", "tiles");
  f.together("phones", ["phone-portrait", "phone-landscape"], {
    min: 10,
    max: 14,
    rate: 1.5,
    cues: [{ text: "폰에서도 할 수 있어요" }, { text: "가로 화면도 지원해요" }],
  });

  // 마무리
  f.chapter = "outro";
  f.one("bleed", "play-late", {
    min: 12,
    max: 18,
    rate: 1.7,
    enter: "slash",
    color: C.gold,
    title: "실제 플레이 · 후반",
  });
  const wall = [
    "chain",
    "syn-prismaticImpact",
    "boss-rook",
    "coop-trait-tether",
    "master-shockwave",
    "enemy-split",
    "item-judgement",
    "boss-queen",
    "master-echoMonarch",
    "terrain-wormhole",
    "coop-syn-encircle",
    "trait-crossCheck",
    "boss-bloodQueen",
    "syn-eclipse",
    "master-astralCrown",
  ];
  f.add("wall", 16, (s) => wall.map((id) => ({ ...hero(clips, id), at: s(0, 1)[0], dur: s(0, 16)[1] })), {
    enter: "tiles",
  });
  f.add("end", 40, () => [], { enter: "flash", title: "브라우저에서 바로 플레이", sub: URL_TEXT });
  return f.film();
}
/** A still frame just after the clip's best moment. */
export const hero = (clips: Clips, id: string) => ({
  id,
  from: Math.min(moment(clips[id]) + 0.12, Math.max(0, clips[id].seconds - 0.1)),
  rate: 0,
});
