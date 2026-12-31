// English captions. The films are cut once, in Korean; english() swaps every piece of text in a finished film.
// Names follow docs/i18n.md. Captions pass quickly: keep each one readable in the time of its Korean line.
// A line break in a "words" card is written \n. `clip-id:글` is for a word whose English depends on the clip.
import type { Film, Label, Scene } from "./film.ts";

export type Lang = "ko" | "en";
export const EN: Record<string, string> = {
  // Pieces, traits, masteries, synergies, terrain
  퀸: "Queen",
  룩: "Rook",
  비숍: "Bishop",
  나이트: "Knight",
  킹: "King",
  충격파: "Shockwave",
  "대각 파동": "Diagonal Burst",
  "큰 걸음": "Long Stride",
  "왕의 걸음": "Royal Step",
  "자력 충격": "Magnet Shock",
  "연쇄의 깨달음": "Chain Insight",
  잔향검: "Echo Blade",
  "기사의 일격": "Knight’s Strike",
  "십자 타격": "Cross Strike",
  바람걸음: "Slipstream",
  "고리 타격": "Ring Strike",
  부채날: "Fan Blade",
  "교차 타격": "Crossfire",
  연결선: "Tether",
  "공명 파동": "Resonance",
  "협공 일격": "Pincer",
  집결: "Rally",
  합류: "Join",
  핀: "Pin",
  수호: "Guard",
  캐슬링: "Castling",
  릴레이: "Relay",
  초신성: "Supernova",
  "빛의 창": "Spear of Light",
  "거인의 보폭": "Giant’s Stride",
  "제왕의 행진": "Emperor’s March",
  "극성 폭풍": "Polar Storm",
  "전장의 통찰": "Battle Wisdom",
  "메아리 칼날": "Resounding Edge",
  "기사의 심판": "Knight’s Judgement",
  "십자 심판": "Cross Judgement",
  무영보: "Shadowless Step",
  "궤도 폭격": "Orbital Strike",
  "폭풍의 칼날": "Storm Blade",
  "교차 섬멸": "Annihilation",
  "사슬 번개": "Chain Lightning",
  "공명 폭발": "Resonant Blast",
  "포위 섬멸": "Total Encirclement",
  "전군 집결": "Full Muster",
  "순간 합류": "Instant Join",
  결박: "Shackle",
  "불굴의 수호": "Unbreakable Guard",
  "왕의 교대": "King’s Exchange",
  "질주 계주": "Sprint Relay",
  "무지개 충격": "Prismatic Impact",
  "갈라진 잔향": "Forked Echo",
  "연쇄 방전": "Arc Circuit",
  "왕의 진군": "Royal Advance",
  일식: "Eclipse",
  "사슬 감옥": "Chain Prison",
  포위망: "Encirclement",
  "진군 나팔": "War Horn",
  "철벽 교대": "Iron Shift",
  "호위 합류": "Escort",
  벽: "Wall",
  "증폭 지대": "Amplifier",
  "감쇠 지대": "Inhibitor",
  웜홀: "Wormhole",
  "위험한 계약": "Risky Contract",
  아이템: "Items",
  "enemy-guardian:수호": "Guardian",
  잔불: "Ember",
  치유: "Healer",
  분열: "Split",
  "특성 적": "Trait enemy",
  "달인 특성": "Mastered trait",

  // What mastered traits do
  "주변을 더 넓게 휩쓸어요": "Hits a wider area",
  "대각선으로 더 멀리 닿아요": "Reaches farther diagonally",
  "약한 적을 더 세게 공격해요": "Hits weak enemies harder",
  "앞으로 더 멀리 베어요": "Hits more enemies ahead",
  "나이트 칸을 더 세게 공격해요": "Hits knight tiles harder",
  "상하좌우로 더 멀리 닿아요": "Reaches farther in a cross",
  "바깥 고리에 피해 3을 줘요": "Outer ring takes 3 damage",
  "부채꼴이 더 넓어져요": "The fan gets wider",
  "나이트 칸과 상하좌우에 피해 3을 줘요": "3 damage: cross + knight",
  "기본 사거리가 더 늘어요": "Even more base range",
  "상하좌우로 더 멀리 가요": "Go farther up/down/left/right",
  "2턴마다 한 번 더 움직여요": "One extra move every 2 turns",
  "두 번 잡을 때마다 경험치 +3": "+3 XP for every 2 kills",
  "연결선이 길어지고 피해 2를 줘요": "Longer line, 2 damage",
  "동료 주변을 더 넓게 공격해요": "Hits more around partner",
  "내 주변을 더 넓게 공격해요": "Hits more around you",
  "동료가 더 멀리 있어도 돼요": "Works from farther apart",
  "1턴마다 합류할 수 있어요": "You can join every turn",
  "줄 옆에 붙은 적도 묶어요": "Also pins beside the line",
  "더 멀리 있는 동료도 지켜요": "Guards from farther away",
  "3턴마다 자리를 바꿀 수 있어요": "Swap places every 3 turns",
  "동료가 더 멀리 움직여요": "Partner moves even farther",

  // Chapters
  "기본 플레이": "The basics",
  특성: "Traits",
  "시너지와 특성 진화": "Synergies and Mastery",
  "적과 특성 적": "Enemies and trait enemies",
  "30턴마다 보스": "A boss every 30 turns",
  "아이템과 지형": "Items and terrain",
  "2인 모드": "Two-player mode",
  "게임 오버와 메뉴": "Game over and menus",
  "PC와 모바일": "PC and mobile",

  // Features: basics
  "체스 기물로 싸우는 턴제 생존 게임": "A turn-based survival game with chess pieces",
  "시작할 기물을 골라요": "Pick your starting piece",
  "약한 기물일수록 점수 배율이 높아요": "Weaker pieces earn a higher score multiplier",
  "8방향 3칸 · 점수 ×1.0": "3 tiles in 8 directions · score ×1.0",
  "상하좌우 3칸 · 점수 ×1.5": "3 tiles up/down/left/right · score ×1.5",
  "대각선 3칸, 위로 1칸 · 점수 ×1.5": "3 tiles diagonally, 1 up · score ×1.5",
  "L자 이동 · 점수 ×1.5": "L-shaped move · score ×1.5",
  "8방향 1칸 · 점수 ×2.0": "1 tile in 8 directions · score ×2.0",
  "적이 먼저 움직여요": "Enemies move first",
  "그다음 내 차례예요": "Then it’s your turn",
  "점선은 적이 움직인 경로예요": "Dotted lines show their moves",
  "처치하면 한\u00a0번\u00a0더": "Kill, move again",
  "적을 잡을 때마다 한 번 더 움직여요": "Every kill gives you another move",
  "계속 잡으면 턴이 안 끝나요": "Keep killing to keep your turn",
  "경험치가 차면 레벨업": "Fill XP to level up",
  "카드 세 장 중 하나를 골라요": "Pick one of three cards",
  "실제 플레이 · 초반": "Gameplay: early game",
  "실제 플레이 · 중반": "Gameplay: mid game",
  "실제 플레이 · 후반": "Gameplay: late game",

  // Features: traits
  "레벨업하면 특성 카드가 세 장 나와요": "Level up to see three trait cards",
  "돋보기를 누르면 자세한 설명이 나와요": "Tap the magnifier for details",
  "리롤로 카드를 다시 뽑을 수 있어요": "Reroll to draw new cards",
  "두 칸 이상 움직여 잡으면 주변도 공격해요": "A kill from 2+ tiles away also hits around it",
  "잡으면 상하좌우도 공격해요": "A kill also hits up, down, left and right",
  "잡으면 대각선도 공격해요": "A kill also hits the diagonals",
  "주변의 약한 적부터 공격해요": "Hits weak enemies nearby first",
  "나이트가 갈 수 있는 칸도 공격해요": "Also hits every tile a knight could reach",
  "움직인 방향으로 직선 공격해요": "Attacks in a line the way you moved",
  "움직인 방향으로 부채꼴 공격해요": "Attacks in a fan the way you moved",
  "3연속 처치부터 바깥쪽 칸도 공격해요": "From a 3-kill streak, also hits an outer ring",
  "2연속 처치부터 나이트 칸과 상하좌우를 공격해요": "From a 2-kill streak, hits cross and knight tiles",
  "기본 사거리가 늘어요": "More base range",
  "잡은 뒤 한 번 더 움직일 수 있어요": "Move once more after a kill",
  "여러 번 잡으면 경험치를 더 받아요": "Extra XP every few kills",
  "Lv. 5에서 특성 경험치를 다 채우면": "Fill a trait’s XP at Lv. 5",
  "달인 특성이 돼요": "and the trait is mastered",
  "완성된 빌드": "A finished build",

  // Features: enemies and bosses
  "적도 체스 규칙대로 움직여요": "Enemies move like chess pieces too",
  "색을 보면 남은 내구도를 알 수 있어요": "Their color shows how much durability is left",
  "주변 적은 특성 공격이 안 통해요": "Traits can’t hurt enemies near it",
  "수호 적을 먼저 잡으면 돼요": "So kill the Guardian first",
  "잡은 자리가 다음 적 턴에 터져요": "Its tile blows up next enemy turn",
  "터지기 전에 피해야 해요": "Get away before it does",
  "주변 적을 회복시켜요": "Heals enemies around it",
  "잡으면 폰 둘로 갈라져요": "Splits into two pawns",
  "화살표 방향으로 돌진해요": "It charges along the arrow",
  "다른 적에 부딪히면 보스도 다쳐요": "Hitting another enemy hurts it too",
  "내구도를 다 깎으면 처치!": "Take all its durability to kill it",
  "처음엔 봉인 상태라 공격이 안 통해요": "It starts sealed and can’t be hit",
  "적 넷을 잡으면 봉인이 풀려요": "4 kills break the seal",
  "풀린 동안에는 매 턴 때릴 수 있어요": "While it’s open, you can hit it every turn",
  "대각선으로 돌진해요": "It charges diagonally",
  "지나간 칸은 한동안 막혀요": "Its path stays blocked for a while",
  "한 번 더 피하고 처치!": "Dodge once more, then kill it",
  "SAFE 칸으로 가야 살아요": "Get to a SAFE tile to survive",
  "금색 칸에 서면 바로 때릴 수 있어요": "From a gold tile, hit it right away",
  "SAFE 칸은 갈수록 줄어들어요": "There are fewer SAFE tiles each time",
  "봉인되면 적부터 잡아야 해요": "When it’s sealed, kill enemies first",
  "공격을 다 넘기고 처치!": "Get past every attack, then kill it",
  "앞의 네 보스 공격을 차례로 써요": "It uses the four earlier bosses’ attacks in turn",

  // Features: items, terrain, contract
  "적 턴 두 번 동안 무적이에요": "Invincible for 2 enemy turns",
  "이동 세 번 동안 사거리 +2": "+2 range for 3 moves",
  "적을 안 잡고 움직여도 두 번까지 턴이 유지돼요": "Two moves without a kill won’t end your turn",
  "모든 적에게 피해 1을 줘요": "Deals 1 damage to every enemy",
  "현재 턴 × 100점을 받아요": "Get 100 points × the current turn",
  "지나갈 수 없어요": "Blocks the way",
  "사거리 +1": "+1 range",
  "사거리 −1": "−1 range",
  "같은 색 웜홀로 이동해요": "Leads to its pair",
  "20턴마다 계약을 고를 수 있어요": "A contract comes every 20 turns",
  "수락하면 특성 적이 나올 확률이 2배": "Accept: twice as many trait enemies",
  "대신 경험치 2배, 점수 1.5배": "In return: 2× XP and 1.5× score",

  // Features: two players
  "방을 만들고 초대 코드를 보내요": "Make a room, send the code",
  "친구가 코드를 입력하면 들어와요": "Your friend joins with it",
  "기물은 각자 골라요": "You each pick a piece",
  "둘 다 준비를 누르면 시작해요": "It starts when you’re both ready",
  "한 보드에서 번갈아 움직여요": "You take turns on one board",
  "점수는 팀 점수로 합쳐져요": "You share one team score",
  "동료 차례에 이동할 칸을 추천할 수 있어요": "Suggest a move on your partner’s turn",
  "보상 카드도 추천할 수 있어요": "You can suggest reward cards too",
  "계약은 둘 다 수락해야 시작돼요": "A contract starts only if you both accept",
  "게임 중에 채팅할 수 있어요": "You can chat during the game",
  "나와 동료 사이의 적을 공격해요": "Hits enemies between you and your partner",
  "내가 잡으면 동료 주변 적도 공격해요": "Your kills also hit enemies around your partner",
  "동료가 가까우면 내 주변 적도 공격해요": "Near your partner, kills also hit around you",
  "동료가 가까우면 사거리가 늘어요": "More range when your partner is close",
  "동료 옆으로 바로 이동해요": "Jump right to your partner’s side",
  "둘 사이에 낀 적은 못 움직여요": "Enemies caught between you can’t move",
  "내가 잡히면 동료가 그 적을 잡고 살려요": "If you’re captured, your partner kills it and saves you",
  "동료와 자리를 바꿔요": "Swap places with your partner",
  "내가 잡으면 동료 사거리가 늘어요": "Your kills give your partner more range",
  "동료가 죽으면": "If your partner dies,",
  "레벨업 보상으로 부활시킬 수 있어요": "a level-up reward can revive them",
  "연결 끊김": "Connection lost",
  "동료 연결이 끊겨도 계속할 수 있어요": "If your partner drops out, you can play on",
  "AUTO가 대신 움직여요": "AUTO moves for them",
  "점수는 팀 점수로 기록돼요": "Your score is saved as a team",
  "죽기 전 10수를 다시 볼 수 있어요": "You can replay the last 10 moves",

  // Features: menus and the end
  "적에게 잡히면 게임 오버예요": "If an enemy captures you, it’s game over",
  "죽기 전 5수를 다시 볼 수 있어요": "You can replay the last 5 moves",
  결과: "Results",
  "순위에 들면 이름과 소감을 남길 수 있어요": "Make the ranking to leave your name and a message",
  랭킹: "Ranking",
  "종합, 기물별, 2인 랭킹이 따로 있어요": "Separate lists for overall, each piece and two players",
  "특성 도감": "Trait Codex",
  "특성 효과를 레벨별로 볼 수 있어요": "See what each trait does at every level",
  "게임 규칙을 그림으로 볼 수 있어요": "The rules, shown in pictures",
  "정보 보기": "Details",
  "마우스를 올리면 설명이 나와요": "Hover over anything to see what it does",
  "게임 설정": "Settings",
  "배경음악을 고를 수 있어요": "Choose the music",
  "음량과 화면 크기도 바꿀 수 있어요": "Change the volume and screen size too",
  "폰에서도 할 수 있어요": "You can play on your phone",
  "가로 화면도 지원해요": "Landscape works too",
  "브라우저에서 바로 플레이": "Play in your browser",

  // Trailer
  "체스 기물로 싸우는": "Fight with\nchess pieces",
  "턴제 생존 게임": "Turn-based\nsurvival",
  "적을 잡으면": "Capture\nan enemy,",
  "한 번 더 이동": "move again",
  "특성 13종": "13 traits",
  "특성을 다 키우면": "Max out\na trait",
  진화: "and it\nevolves",
  "일직선으로 돌진해요": "Charges in a straight line",
  "적을 잡아야 봉인이 풀려요": "Kill enemies to break its seal",
  "지나간 칸을 막아요": "Blocks the tiles it crosses",
  "SAFE 칸에서만 살아남아요": "Only SAFE tiles keep you alive",
  "앞선 네 보스의 공격을 다 써요": "Uses all four earlier bosses’ attacks",
  "같은 보드에서 번갈아 움직여요": "Take turns on the same board",
};
const HANGUL = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;
/** The English for `text`, or undefined when the list does not have it. */
function look(text: string, clip = ""): string | undefined {
  if (!HANGUL.test(text)) return text;
  const own = EN[`${clip}:${text}`] ?? EN[text];
  if (own) return own;
  if (text.includes("+")) {
    const parts = text.split("+").map((p) => look(p, clip));
    return parts.includes(undefined) ? undefined : parts.join("+");
  }
  const base = text.endsWith(" 달인") && look(text.slice(0, -3), clip);
  return base ? base + " Mastery" : undefined;
}
/** The same film with English text. `missing` hears of each text without English; by default that is an error. */
export function english(
  film: Film,
  missing: (text: string, scene: Scene) => void = (text) => {
    throw new Error("no English in src/core/en.ts: " + text);
  },
): Film {
  const scenes = film.scenes.map((scene): Scene => {
    const first = scene.takes[0]?.id;
    const say = <T extends string | undefined>(text: T, clip = first): T => {
      if (!text) return text;
      const found = look(text, clip);
      if (found === undefined) missing(text, scene);
      return (found ?? text) as T;
    };
    // Captions keep the pace of the Korean: it was timed by the length of its lines.
    const cues = (list: Scene["cues"], clip = first) =>
      list.map((c) => ({ ...c, text: say(c.text, clip), read: c.text.length }));
    const labels = scene.labels.map((l, i): Label => {
      const clip = scene.takes[i]?.id ?? first;
      return {
        ...l,
        name: say(l.name, clip),
        line: say(l.line, clip),
        note: say(l.note, clip),
        badge: l.badge && [say(l.badge[0]), say(l.badge[1])],
        cues: l.cues && cues(l.cues, clip),
      };
    });
    // A Korean chapter card adds its English word below, which would only repeat the heading here.
    return {
      ...scene,
      title: scene.layout === "chapter" ? "" : say(scene.title),
      sub: say(scene.sub),
      note: say(scene.note),
      kind: say(scene.kind),
      labels,
      cues: cues(scene.cues),
    };
  });
  return { ...film, scenes };
}
