import type { Clips } from "./clips.ts";
import { heroTake, moment } from "./clips.ts";
import { C, Cutter, type Film, type Label } from "./film.ts";
import { MASTER_NOTE, URL_TEXT } from "./features.ts";

export function trailer(clips: Clips): Film {
  const f = new Cutter(clips);
  const words = (title: string, notes: number, options: object = {}) =>
    f.add("words", notes, () => [], { title, bgm: "full", ...options });
  /** Quick cuts inside one scene, so the big name stays where the eye already is. */
  const burst = (
    cuts: [id: string, name: string, pick?: number][],
    each: number,
    options: { color?: string; flip?: boolean; align?: number; near?: number } = {},
    layout: "deck" | "band" = "deck",
  ) =>
    cuts.forEach(([id, name, pick], i) =>
      f.hit(layout, id, each, {
        pick,
        title: name,
        step: i,
        steps: cuts.length,
        enter: i ? "cut" : "flash",
        color: C.cyan,
        note: /master-/.test(id) ? MASTER_NOTE[id.split("-").at(-1)!] : undefined,
        kind: "달인 특성",
        ...options,
      }),
    );

  f.chapter = "hook";
  f.song("board", 16);
  words("체스 기물로 싸우는", 8, { piece: "knight" });
  words("턴제 생존 게임", 8, { piece: "rook", color: C.red, flip: true });
  f.hit("bleed", "turn-cycle", 8, { enter: "flash" });
  f.hit("bleed", "play-early", 8, { rate: 1.5 });
  f.add("title", 16, () => [], { enter: "flash" });

  f.chapter = "play";
  f.add(
    "strips",
    24,
    (s) =>
      ["piece-queen", "piece-rook", "piece-bishop", "piece-knight", "piece-king"].map((id, i) =>
        heroTake(clips[id], ...s(i * 4, 24 - i * 4)),
      ),
    {
      enter: "slash",
      step: 4,
      labels: (
        [
          ["퀸", C.cyan],
          ["룩", C.gold],
          ["비숍", C.pink],
          ["나이트", C.cyan],
          ["킹", C.gold],
        ] as const
      ).map(([name, color]) => ({ name, color }) as Label),
    },
  );
  words("적을 잡으면", 4, { color: C.pink });
  words("한 번 더 이동", 4, { color: C.pink, flip: true });
  f.hit("bleed", "chain", 16, { enter: "flash", pick: /^chain 8/, align: 0.9, rate: 1.6 });

  f.chapter = "traits";
  words("특성 13종", 8, { color: C.gold, piece: "queen" });
  burst(
    [
      ["trait-shockwave", "충격파"],
      ["trait-crossCheck", "십자 타격"],
      ["trait-echoBlade", "잔향검"],
      ["trait-fork", "기사의 일격"],
      ["trait-echoMonarch", "부채날"],
      ["trait-astralCrown", "고리 타격"],
    ],
    4,
  );
  burst(
    [
      ["syn-prismaticImpact", "무지개 충격"],
      ["syn-eclipse", "일식"],
    ],
    8,
    { color: "#d66efd", flip: true, near: 1 },
  );
  words("특성을 다 키우면", 4, { color: C.gold });
  words("진화", 4, { color: C.gold, piece: "queen", flip: true });
  burst(
    [
      ["master-shockwave", "초신성"],
      ["master-diagonalBurst", "빛의 창"],
      ["master-fork", "기사의 심판"],
      ["master-crossCheck", "십자 심판"],
      ["master-echoMonarch", "폭풍의 칼날"],
      ["master-circuitSovereign", "교차 섬멸"],
    ],
    8,
    { color: C.gold },
  );
  f.hit("bleed", "evolve", 8, { enter: "flash", pick: /^evolve/, near: 1.3 });
  f.hit("bleed", "late-build", 16, { enter: "flash", pick: /^strike4/, align: 0.5 });

  // One card each: the attack only this boss has, with its name and what it does.
  f.chapter = "boss";
  f.song("boss", 8);
  words("30턴마다 보스", 8, { color: C.red, piece: "queen" });
  type Cut = [mark: RegExp, lead: number]; // the picture starts `lead` seconds before the mark
  const BOSS: [string, string, string, string, string, number, Cut[]][] = [
    [
      "boss-rook",
      "IRON ROOK",
      "일직선으로 돌진해요",
      "rook",
      "#ff4d6d",
      12,
      [
        [/^open1/, 0.75],
        [/^open2/, 0.85],
      ],
    ],
    ["boss-bloodQueen", "BLOOD QUEEN", "적을 잡아야 봉인이 풀려요", "queen", "#ff3b5c", 12, [[/^seal4/, 1.7]]],
    ["boss-bishop", "VOID BISHOP", "지나간 칸을 막아요", "bishop", "#c084fc", 12, [[/^open1/, 1.0]]],
    [
      "boss-checkmateBishop",
      "CHECKMATE BISHOP",
      "SAFE 칸에서만 살아남아요",
      "bishop",
      "#53f0e4",
      12,
      [[/^telegraph1/, 0]],
    ],
    [
      "boss-queen-patterns",
      "CROWN QUEEN",
      "앞선 네 보스의 공격을 다 써요",
      "queen",
      "#ffd166",
      16,
      [
        [/^open-charge/, 0.6],
        [/^open-blood/, 0.6],
        [/^open-void/, 0.6],
        [/^sanctuary/, -0.05],
      ],
    ],
  ];
  BOSS.forEach(([id, title, sub, piece, color, notes, cuts], i) =>
    f.add(
      "boss",
      notes,
      (s) =>
        cuts.map(([mark, lead], k) => {
          const [at, dur] = s((k * notes) / cuts.length, ((k + 1) * notes) / cuts.length);
          return { id, at, dur, from: Math.max(0, moment(clips[id], mark) - lead), rate: 1.1 };
        }),
      { title, sub, piece, color, enter: "flash", flip: i % 2 === 1, step: i, steps: 5 },
    ),
  );
  // Wide pictures: a wormhole only reads when both of its ends are in view.
  f.hit("band", "item-judgement", 8, { color: C.pink, title: "아이템", step: 0, steps: 3, enter: "slash" });
  f.hit("band", "terrain-wormhole", 12, {
    color: C.pink,
    title: "웜홀",
    step: 1,
    steps: 3,
    pick: /^warp/,
    align: 0.45,
  });
  f.hit("band", "risk", 8, { color: C.pink, title: "위험한 계약", step: 2, steps: 3, pick: /^accept/, align: 0.8 });

  f.chapter = "coop";
  f.song("climb", 8);
  words("2인 모드", 8, { color: "#5dff9b", piece: "knight" });
  f.hit("duo", "coop-play", 16, {
    color: "#5dff9b",
    enter: "slash",
    cues: [{ text: "같은 보드에서 번갈아 움직여요" }],
  });
  burst(
    [
      ["coop-master-tether", "사슬 번개", 1.6],
      ["coop-master-resonance", "공명 폭발", 1.8],
      ["coop-master-pincer", "포위 섬멸", 2.8],
    ],
    8,
    { color: "#5dff9b" },
    "band",
  );

  f.chapter = "finale";
  f.hit("bleed", "play-late", 16, { enter: "flash", pick: 12.8, align: 0.8 });
  const rush = [
    "chain",
    "boss-rook",
    "master-shockwave",
    "coop-master-relay",
    "syn-forkedEcho",
    "enemy-split",
    "item-judgement",
    "boss-queen",
    "master-astralCrown",
    "coop-syn-encircle",
    "trait-magnet",
    "boss-bloodQueen",
    "syn-arcCircuit",
    "enemy-ember",
    "master-magnet",
    "play-late",
  ];
  rush.forEach((id, i) => f.hit("bleed", id, 2, { enter: i % 4 ? "cut" : "flash", rate: 1.2, near: 1.3 }));
  f.hit("bleed", "checkmate", 8, { color: C.red, bgm: "low", pick: /^captured/ });
  words("It’s your turn...", 8, { bgm: "off" });
  f.add("end", 48, () => [], { enter: "flash", title: "브라우저에서 바로 플레이", sub: URL_TEXT });
  return f.film();
}
