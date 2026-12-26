import { moment, type Clips } from "./clips.ts";
import { C, Cutter, type Film, type Label } from "./film.ts";

export const URL_TEXT = "l980l.github.io/its-my-turn-check";
const LV: [string, string] = ["Lv. 1", "Lv. 5"];
const trait = (name: string, line: string, color = C.cyan): Label => ({ name, line, color, badge: LV });

export function features(clips: Clips): Film {
  const f = new Cutter(clips);
  const chapter = (id: string, title: string, sub: string, piece: string, color: string, enter: "slash" | "tiles" = "slash") => {
    f.chapter = id; f.add("chapter", 12, () => [], { title, sub, piece, color, enter, bgm: "low" });
  };

  // 여는 화면
  f.hit("bleed", "late-build", 8, { bgm: "low", pick: /^strike4/ });
  f.hit("bleed", "boss-queen", 4, { bgm: "low", align: 0.6 });
  f.hit("bleed", "coop-master-tether", 4, { bgm: "low" });
  f.add("title", 16, () => [], { enter: "flash" });
  f.one("cinema", "menu", { max: 8, cues: [{ text: "체스 기물 하나로 끝까지 버티는 턴제 생존 게임" }] });

  // 기본 플레이
  chapter("basic", "BASICS", "기본 플레이", "pawn", C.cyan);
  f.one("cinema", "piece-select", { max: 9, push: { zoom: 1.55, in: "open", out: "pick" }, cues: [{ text: "먼저 함께할 기물을 골라요" }, { text: "약한 기물일수록 점수 배율이 높아요" }] });
  f.turns("accordion", ["piece-queen", "piece-rook", "piece-bishop", "piece-knight", "piece-king"], { min: 4, max: 6, enter: "tiles", color: C.gold, labels: [
    { name: "퀸", line: "여덟 방향으로 시원하게 · 점수 ×1.0", piece: "queen" }, { name: "룩", line: "가로와 세로로 곧게 · 점수 ×1.5", piece: "rook" }, { name: "비숍", line: "대각선, 그리고 위로 한 칸 · 점수 ×1.5", piece: "bishop" },
    { name: "나이트", line: "L자로 뛰어넘기 · 점수 ×1.5", piece: "knight" }, { name: "킹", line: "한 칸씩, 대신 점수 ×2.0", piece: "king" }] });
  f.one("cinema", "turn-cycle", { max: 12, enter: "slash", cues: [{ text: "적이 먼저 움직이고" }, { text: "그다음이 내 차례예요", mark: "my turn" }, { text: "점선은 적이 지나온 길이에요" }] });
  f.one("board", "chain", { max: 11, enter: "flash", color: C.pink, title: "처치하면 한\u00a0번\u00a0더", cues: [{ text: "적을 잡을 때마다 한 번 더 움직여요" }, { text: "끊기지 않으면 계속 내 차례예요" }] });
  f.one("cinema", "levelup", { max: 14, color: C.gold, push: { zoom: 1.22, in: "levelup", out: "pick" }, cues: [{ text: "경험치가 차면 레벨업" }, { text: "카드 세 장 중 하나를 골라요", mark: "^levelup" }] });
  f.one("bleed", "play-early", { min: 12, max: 20, rate: 1.6, enter: "slash", title: "실제 플레이 · 초반" });

  // 특성
  chapter("traits", "TRAITS", "특성", "knight", C.pink, "tiles");
  f.one("cinema", "cards", { max: 13, color: C.pink, push: { zoom: 1.22, in: "levelup|open", out: "pick" }, cues: [{ text: "세 장을 비교하고 하나를 골라요" }, { text: "돋보기를 누르면 자세한 설명이 나와요", mark: "detail" }, { text: "마음에 안 들면 다시 뽑아요", mark: "reroll" }] });
  f.turns("accordion", ["trait-shockwave", "trait-crossCheck", "trait-diagonalBurst"], { max: 8, enter: "slash", labels: [
    trait("충격파", "두 칸 넘게 달려가 잡으면 주변까지"), trait("십자 타격", "잡은 자리에서 상하좌우로", C.gold), trait("대각 파동", "잡은 자리에서 대각선으로", C.pink)] });
  f.one("board", "trait-magnet", { max: 9, enter: "flash", color: C.pink, title: "자력 충격", labels: [trait("자력 충격", "")], cues: [{ text: "주변에서 약한 적부터 때려요" }] });
  f.one("board", "trait-fork", { max: 9, flip: true, color: C.cyan, title: "기사의 일격", labels: [trait("기사의 일격", "")], cues: [{ text: "나이트가 닿는 칸까지 때려요" }] });
  f.turns("accordion", ["trait-echoBlade", "trait-echoMonarch", "trait-astralCrown"], { max: 8, enter: "tiles", labels: [
    trait("잔향검", "달려간 방향으로 곧게", C.cyan), trait("부채날", "달려간 방향으로 넓게", C.pink), trait("고리 타격", "연속 처치 3회부터 바깥 고리", C.gold)] });
  f.one("board", "trait-circuitSovereign", { max: 9, enter: "flash", color: C.gold, title: "교차 타격", labels: [trait("교차 타격", "")], cues: [{ text: "연속 처치 2회부터 나이트 칸과 십자를 함께 때려요" }] });
  f.together("split", ["trait-longStride", "trait-royalStep"], { max: 11, enter: "slash", labels: [trait("큰 걸음", "기본 사거리가 늘어요"), trait("왕의 걸음", "상하좌우로 더 멀리 가요", C.gold)] });
  f.together("split", ["trait-slipstream", "trait-chainSpark"], { max: 11, enter: "cut", flip: true, labels: [trait("바람걸음", "잡은 뒤 한 번 더 피해요", C.pink), trait("연쇄의 깨달음", "잡을수록 경험치가 더 쌓여요", C.cyan)] });

  // 시너지·달인
  chapter("growth", "SYNERGY", "시너지와 달인", "queen", C.gold);
  const SYN: [string, string, string, string, string][] = [
    ["prismaticImpact", "무지개 충격", "충격파", "대각 파동", "#d66efd"], ["forkedEcho", "갈라진 잔향", "잔향검", "기사의 일격", "#67e8f9"], ["arcCircuit", "연쇄 방전", "자력 충격", "연쇄의 깨달음", "#facc15"],
    ["royalVector", "왕의 진군", "큰 걸음", "왕의 걸음", "#86efac"], ["eclipse", "일식", "고리 타격", "부채날", "#a5b0ff"]];
  SYN.forEach(([id, name, a, b, color], i) => f.one("formula", "syn-" + id, { min: 5, max: 7, color, title: name, sub: `${a}+${b}`, enter: i ? (i % 2 ? "cut" : "flash") : "tiles", flip: i % 2 === 1 }));
  f.one("cinema", "evolve", { near: 1.3, max: 10, color: C.gold, enter: "slash", cues: [{ text: "끝까지 키운 특성은" }, { text: "달인으로 진화해요", mark: "evolve|master|mastery" }] });
  const MASTER: [string, string, string][] = [["shockwave", "초신성", "충격파"], ["diagonalBurst", "빛의 창", "대각 파동"], ["magnet", "극성 폭풍", "자력 충격"], ["echoBlade", "메아리 칼날", "잔향검"], ["fork", "기사의 심판", "기사의 일격"],
    ["crossCheck", "십자 심판", "십자 타격"], ["astralCrown", "궤도 폭격", "고리 타격"], ["echoMonarch", "폭풍의 칼날", "부채날"], ["circuitSovereign", "교차 섬멸", "교차 타격"]];
  MASTER.forEach(([id, name, base], i) => f.hit("deck", "master-" + id, i < 3 ? 16 : 12, { color: [C.gold, C.cyan, C.pink][i % 3], title: name, sub: base, flip: i % 2 === 1, step: i, steps: 9, enter: i ? "cut" : "flash" }));
  f.together("grid", ["master-longStride", "master-royalStep", "master-slipstream", "master-chainSpark"], { max: 10, enter: "tiles", labels: [
    { name: "거인의 보폭", line: "큰 걸음 달인" }, { name: "제왕의 행진", line: "왕의 걸음 달인", color: C.gold }, { name: "무영보", line: "바람걸음 달인", color: C.pink }, { name: "전장의 통찰", line: "연쇄의 깨달음 달인" }] });
  f.one("bleed", "late-build", { max: 14, enter: "flash", color: C.gold, title: "완성된 빌드" });

  // 적과 특성 적
  chapter("enemies", "ENEMIES", "적과 특성 적", "bishop", C.red, "tiles");
  f.one("cinema", "enemy-pieces", { max: 13, color: C.red, cues: [{ text: "적도 체스 규칙대로 움직여요" }, { text: "색을 보면 남은 내구도를 알 수 있어요" }] });
  f.one("board", "enemy-guardian", { max: 11, enter: "slash", color: "#55e6e0", title: "수호", sub: "특성 적", cues: [{ text: "주변 적을 특성 공격에서 지켜요" }, { text: "수호자부터 잡으면 뚫려요" }] });
  f.one("board", "enemy-ember", { max: 11, flip: true, color: "#ff9f43", title: "잔불", sub: "특성 적", cues: [{ text: "잡은 자리가 다음 적 턴에 터져요" }, { text: "폭발 전에 자리를 옮겨요" }] });
  f.together("split", ["enemy-healer", "enemy-split"], { max: 11, enter: "tiles", labels: [{ name: "치유", line: "곁에 있는 적을 회복시켜요", color: "#6ee787" }, { name: "분열", line: "잡으면 폰 둘로 갈라져요", color: "#c084fc" }] });

  // 보스
  chapter("boss", "BOSS", "30턴마다 보스", "rook", C.red);
  type Part = [text: string, mark: RegExp, beats: number, last?: boolean];
  const BOSS: [string, string, string, string, Part[]][] = [
    ["rook", "IRON ROOK", "rook", "#ff4d6d", [["가로나 세로 한 줄을 예고해요", /^telegraph1/, 4], ["붉은 선을 피하면 빈틈이 생겨요", /^(open|hit)1/, 5], ["그때 밟아서 때려요", /^kill/, 6, true]]],
    ["bloodQueen", "BLOOD QUEEN", "queen", "#ff3b5c", [["봉인된 채로 나타나요", /^seal/, 4], ["적 넷을 잡으면 봉인이 풀려요", /^seal2/, 5], ["그다음은 피하고, 때리고", /^hit1/, 6]]],
    ["bishop", "VOID BISHOP", "bishop", "#c084fc", [["이번엔 대각선이에요", /^telegraph1/, 4], ["피한 다음 바로 반격해요", /^(open|hit)1/, 5], ["마지막 한 칸까지 침착하게", /^kill/, 5, true]]],
    ["checkmateBishop", "CHECKMATE BISHOP", "bishop", "#53f0e4", [["SAFE 칸에 서야 살아남아요", /^telegraph1/, 5], ["도착하면 반격할 차례예요", /^(open|hit)1/, 5], ["다음 SAFE 칸도 놓치지 마세요", /^telegraph2/, 5]]],
    ["queen", "CROWN QUEEN", "queen", "#ffd166", [["여덟 방향 중 한 줄을 노려요", /^telegraph1/, 4], ["RAGE 상태에선 두 줄을 함께 예고해요", /^rage/, 6], ["두 줄을 다 피하고 마무리!", /^kill/, 6, true]]]];
  BOSS.forEach(([id, name, piece, color, parts], i) => {
    f.add("boss", 8, () => [], { title: name, piece, color, enter: "flash", flip: i % 2 === 1, bgm: "low", step: i, steps: 5 });
    f.parts("cinema", "boss-" + id, parts.map(([text, mark, beats, last]) => ({ text, mark, beats, last, cueLead: last ? 1.6 : 0.3 })), { color, title: name, near: 1.3 });
  });

  // 아이템과 지형
  chapter("items", "ITEMS", "아이템과 지형", "king", C.gold, "tiles");
  const ITEM: [string, string, string, string][] = [["aegis", "KING'S AEGIS", "적 턴 두 번 동안 잡히지 않아요", C.cyan], ["stride", "LONG STRIDE RUNE", "세 번 움직일 동안 두 칸 더 멀리", C.pink], ["necklace", "SILVER NECKLACE", "공격하지 않아도 턴이 이어져요", "#dfe6ff"],
    ["judgement", "JUDGEMENT", "모든 적에게 피해를 1씩 줘요", C.red], ["chest", "TREASURE CHEST", "오래 버틸수록 점수를 많이 줘요", C.gold]];
  ITEM.forEach(([id, name, text, color], i) => f.one("board", "item-" + id, { min: 5, max: 8, color, title: name, cues: [{ text }], flip: i % 2 === 1, step: i, steps: 5, enter: i ? "cut" : "slash" }));
  f.together("grid", ["terrain-wall", "terrain-amplifier", "terrain-inhibitor", "terrain-wormhole"], { min: 8, max: 12, enter: "tiles", labels: [
    { name: "벽", line: "지나갈 수 없어요", color: "#dfe6ff" }, { name: "증폭 지대", line: "사거리 +1", color: C.cyan }, { name: "감쇠 지대", line: "사거리 −1", color: C.red }, { name: "웜홀", line: "같은 색으로 나와요", color: C.pink }] });

  // 위험한 계약
  chapter("risk", "RISK", "위험한 계약", "queen", C.pink);
  f.one("cinema", "risk", { min: 9, max: 14, color: C.pink, push: { zoom: 1.7, in: "offer", out: "accept" }, cues: [{ text: "20턴마다 계약을 제안받아요" }, { text: "수락하면 특성 적이 두 배 자주 나와요", mark: "accept", lead: 1.6 }, { text: "대신 경험치 두 배, 점수 1.5배" }] });
  f.one("bleed", "play-mid", { min: 12, max: 20, rate: 1.6, enter: "slash", color: C.pink, title: "실제 플레이 · 중반" });

  // 2인 모드
  chapter("coop", "CO-OP", "둘이서 한 보드", "knight", "#5dff9b", "tiles");
  const G = "#5dff9b", duo = (id: string, texts: string[], max = 12) => f.one("duo", id, { max, min: 7, color: G, cues: texts.map((text) => ({ text })), rate: 1.4, enter: "cut" });
  duo("coop-lobby", ["방을 만들고 초대 코드를 보내요", "친구는 코드만 넣으면 들어와요"], 14);
  duo("coop-pick", ["기물은 각자 골라요", "둘 다 준비하면 시작이에요"]);
  duo("coop-play", ["한 보드에서 번갈아 움직여요", "함께 버티고, 점수도 함께 쌓아요"], 16);
  duo("coop-hint", ["동료 차례엔 갈 곳을 추천해 줘요"]);
  duo("coop-reward", ["보상 카드도 같이 보고 추천해요"]);
  duo("coop-vote", ["계약은 둘 다 수락해야 시작돼요"]);
  duo("coop-chat", ["게임하면서 채팅도 할 수 있어요"]);
  const ct = (name: string, line: string, color = G): Label => ({ name, line, color });
  f.turns("tabs", ["coop-trait-tether", "coop-trait-resonance", "coop-trait-pincer"], { min: 4, max: 7, color: G, enter: "tiles", labels: [ct("연결선", "나와 동료 사이의 적을 때려요"), ct("공명 파동", "내가 잡으면 동료 주변까지 울려요", C.cyan), ct("협공 일격", "동료가 가까우면 내 주변도 때려요", C.gold)] });
  f.turns("tabs", ["coop-trait-rally", "coop-trait-join", "coop-trait-pin"], { min: 4, max: 7, color: G, enter: "slash", labels: [ct("집결", "가까이 있으면 더 멀리 가요", C.gold), ct("합류", "동료 옆으로 바로 이동해요"), ct("핀", "둘 사이에 낀 적은 못 움직여요", C.pink)] });
  f.turns("tabs", ["coop-trait-guard", "coop-trait-castling", "coop-trait-relay"], { min: 4, max: 7, color: G, enter: "tiles", labels: [ct("수호", "잡혀도 동료가 되잡아 살려요", C.cyan), ct("캐슬링", "동료와 자리를 바꿔요", C.pink), ct("릴레이", "내가 잡으면 동료가 더 멀리 가요")] });
  const CSYN: [string, string, string, string, string][] = [["chainPrison", "사슬 감옥", "연결선", "핀", "#fca5a5"], ["encircle", "포위망", "협공 일격", "공명 파동", "#fb923c"], ["warHorn", "진군 나팔", "집결", "릴레이", "#bef264"], ["ironShift", "철벽 교대", "수호", "캐슬링", "#93c5fd"], ["escortJoin", "호위 합류", "합류", "수호", "#c4b5fd"]];
  CSYN.forEach(([id, name, a, b, color], i) => f.one("formula", "coop-syn-" + id, { min: 4, max: 6, color, title: name, sub: `${a}+${b}`, enter: i ? "cut" : "flash", flip: i % 2 === 1 }));
  const CM: [string, string, string][] = [["tether", "사슬 번개", "연결선"], ["resonance", "공명 폭발", "공명 파동"], ["pincer", "포위 섬멸", "협공 일격"], ["rally", "전군 집결", "집결"], ["join", "순간 합류", "합류"], ["pin", "결박", "핀"], ["guard", "불굴의 수호", "수호"], ["castling", "왕의 교대", "캐슬링"], ["relay", "질주 계주", "릴레이"]];
  CM.forEach(([id, name, base], i) => f.hit("band", "coop-master-" + id, i < 1 ? 16 : 12, { color: [C.gold, G, C.pink][i % 3], title: name, sub: base, flip: i % 2 === 1, step: i, steps: 9, enter: i ? "cut" : "slash" }));
  f.one("duo", "coop-revive", { max: 14, color: G, enter: "tiles", cues: [{ text: "동료가 쓰러져도" }, { text: "레벨업 보상으로 되살릴 수 있어요", mark: "levelup" }] });
  // Only the player who stayed: the other screen goes its own way once it is cut off.
  f.one("tilt", "coop-disconnect", { tall: true, max: 14, rate: 1.4, color: G, title: "연결 끊김", cues: [{ text: "동료가 나가도 게임은 이어져요" }, { text: "AUTO가 대신 움직여요", mark: "^auto", lead: 0.5 }] });
  f.one("duo", "coop-result", { max: 16, color: G, enter: "slash", cues: [{ text: "마지막 점수는 팀 점수로 남아요" }, { text: "쓰러지기 전 열 수를 되감아 봐요", mark: "^replay" }] });

  // 끝과 메뉴
  chapter("menus", "GAME OVER", "끝, 그리고 메뉴", "king", C.cyan);
  f.one("cinema", "checkmate", { max: 9, color: C.red, bgm: "low", cues: [{ text: "피할 곳이 없으면, 체크메이트" }] });
  f.one("cinema", "rewind", { max: 11, enter: "tiles", cues: [{ text: "마지막 다섯 수를 되감아 볼 수 있어요" }] });
  f.one("tilt", "result", { tall: true, max: 9, enter: "slash", color: C.gold, title: "결과", cues: [{ text: "순위에 들면 이름과 소감을 남겨요" }] });
  f.one("tilt", "ranking", { tall: true, look: { x: 0.5, y: 0.3, zoom: 1.3 }, max: 9, flip: true, color: C.gold, title: "랭킹", cues: [{ text: "종합, 기물별, 2인 순위를 따로 봐요" }] });
  f.one("tilt", "codex", { tall: true, look: { x: 0.5, y: 0.5, zoom: 1.28 }, max: 10, enter: "slash", color: C.pink, title: "특성 도감", cues: [{ text: "모든 특성을 레벨별로 미리 봐요" }] });
  f.one("tilt", "howto", { tall: true, look: { x: 0.5, y: 0.4, zoom: 1.2 }, max: 9, flip: true, title: "HOW TO PLAY", cues: [{ text: "규칙은 그림으로 알려 줘요" }] });
  f.one("tilt", "tooltip", { tall: true, max: 18, rate: 1.4, visit: { zoom: 1.75, spots: [{ mark: "enemy", x: 0.34, y: 0.62 }, { mark: "boss", x: 0.74, y: 0.52 }, { mark: "item", x: 0.68, y: 0.74 }, { mark: "terrain", x: 0.44, y: 0.74 }] }, enter: "slash", color: C.red, title: "정보 보기", cues: [{ text: "마우스를 올리면 바로 설명이 나와요" }] });
  f.one("tilt", "settings", { look: { x: 1, y: 1, zoom: 2.45 }, max: 11, flip: true, title: "게임 설정", cues: [{ text: "소리와 화면 크기를 입맛대로 바꿔요" }] });

  // 여러 기기
  chapter("devices", "ANYWHERE", "PC에서도, 폰에서도", "pawn", C.cyan, "tiles");
  f.together("phones", ["phone-portrait", "phone-landscape"], { min: 14, max: 20, rate: 1.2, cues: [{ text: "세로로 들어도" }, { text: "가로로 눕혀도 그대로 즐겨요" }] });

  // 마무리
  f.chapter = "outro";
  f.one("bleed", "play-late", { min: 16, max: 24, rate: 1.6, enter: "slash", color: C.gold, title: "실제 플레이 · 후반" });
  const wall = ["chain", "syn-prismaticImpact", "boss-rook", "coop-trait-tether", "master-shockwave", "enemy-split", "item-judgement", "boss-queen", "master-echoMonarch", "terrain-wormhole", "coop-syn-encircle", "trait-crossCheck", "boss-bloodQueen", "syn-eclipse", "master-astralCrown"];
  f.add("wall", 16, (s) => wall.map((id) => ({ ...hero(clips, id), at: s(0, 1)[0], dur: s(0, 16)[1] })), { enter: "tiles" });
  f.add("end", 40, () => [], { enter: "flash", title: "이제, 내 차례", sub: URL_TEXT });
  return f.film();
}
/** A still frame just after the clip's best moment. */
export const hero = (clips: Clips, id: string) => ({ id, from: Math.min(moment(clips[id]) + 0.12, Math.max(0, clips[id].seconds - 0.1)), rate: 0 });
