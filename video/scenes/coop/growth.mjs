// Two-player synergies and masteries: bigger boards than the plain traits.
import { at, finish, go, local, nextTurn, pawns } from "./lib.mjs";
const scene = (id, title, seed, run) => ({ id, title, seed, page: "coop", view: "close", run });
const guarded = (t, wave) =>
  t.until(`document.querySelector("#coopFrame0").contentWindow.__S.coopGuardedAt?.wave>=${wave}`, 5000);
export default [
  scene("coop-syn-chainPrison", "2인 시너지 · 사슬 감옥", 21, async (t) => {
    // The row between them is held, then one kill breaks every tough piece in it.
    await local(t, {
      p1: { piece: "rook", x: -3, y: 2 },
      p2: { piece: "rook", x: 3, y: -2 },
      traits: { tether: 2, pin: 1 },
      enemies: [
        ...pawns([-2, 0]),
        ...at("rook", 2, [-1, 0], [1, 0]),
        ...at("queen", 2, [0, 0], [2, 0]),
        ...pawns([-8, -1], [8, 2]),
      ],
    });
    await t.roll();
    await t.wait(800);
    await go(t, 0, -3, 0);
    await go(t, 1, 3, 0, { mark: "pin" });
    await nextTurn(t);
    await t.wait(800);
    await go(t, 0, -2, 0, { mark: "chainPrison", time: 500 });
    await finish(t, 2);
    await t.wait(1700);
  }),
  scene("coop-syn-encircle", "2인 시너지 · 포위망", 22, async (t) => {
    await local(t, {
      p1: { piece: "queen", x: -3, y: 0 },
      p2: { piece: "king", x: 3, y: 0 },
      traits: { pincer: 1, resonance: 1 },
      enemies: [
        ...pawns([0, 0], [1, 0], [2, -1], [2, 1]),
        ...at("rook", 2, [1, -2], [2, -2], [1, 2], [2, 2]),
        ...pawns([3, -3], [4, -3], [4, 0], [4, 1]),
        ...at("bishop", 2, [5, -1], [5, -2], [4, -2]),
      ],
    });
    await t.roll();
    await t.wait(1000);
    await go(t, 0, 0, 0, { mark: "encircle", time: 550 });
    await t.wait(500);
    await go(t, 0, 3, -3, { mark: "encircle", time: 500 });
    await finish(t, 0);
    await t.wait(1800);
  }),
  scene("coop-syn-warHorn", "2인 시너지 · 진군 나팔", 23, async (t) => {
    // Seen from P2: after P1's kill the rook crosses six cells at once.
    await local(t, {
      view: 1,
      p1: { piece: "knight", x: 2, y: -1 },
      p2: { piece: "rook", x: -5, y: 2 },
      traits: { rally: 1, relay: 2 },
      enemies: [...pawns([3, 1], [1, 2], [1, -2], [-3, -2])],
    });
    await t.roll();
    await t.wait(900);
    await go(t, 0, 3, 1, { mark: "relay" });
    await go(t, 0, 2, -1);
    await nextTurn(t, 1);
    t.mark("warHorn");
    await t.wait(900);
    await go(t, 1, 1, 2, { mark: "kill", time: 600 });
    await go(t, 1, 1, -2, { mark: "kill" });
    await go(t, 1, -3, -2, { mark: "kill" });
    await finish(t, 0);
    await t.wait(1300);
  }),
  scene("coop-syn-ironShift", "2인 시너지 · 철벽 교대", 24, async (t) => {
    // Swap, be saved by the guard, and swap again at once.
    await local(t, {
      p1: { piece: "king", x: -2, y: 0 },
      p2: { piece: "queen", x: 2, y: 0 },
      traits: { guard: 1, castling: 1 },
      enemies: [...at("queen", 1, [5, 0]), ...pawns([-2, -3], [5, 3], [5, -3])],
    });
    await t.roll();
    await t.wait(900);
    await go(t, 0, 2, 0, { mark: "castling", time: 600 });
    await go(t, 1, -2, -3, { mark: "kill" });
    await go(t, 1, -1, -2);
    await guarded(t, 32);
    t.mark("guard");
    await nextTurn(t);
    await t.wait(1000);
    await go(t, 0, -1, -2, { mark: "castling", time: 600 });
    await go(t, 1, 4, 2, { mark: "kill" });
    await finish(t, 1);
    await t.wait(1300);
  }),
  scene("coop-syn-escortJoin", "2인 시너지 · 호위 합류", 25, async (t) => {
    // The guard is spent on the first queen; joining readies it for the second one.
    await local(t, {
      p1: { piece: "king", x: -2, y: 1 },
      p2: { piece: "rook", x: 1, y: 1 },
      traits: { join: 1, guard: 1 },
      enemies: [...at("queen", 1, [-4, 0]), ...at("queen", 1, [8, 0])],
    });
    await t.roll();
    await t.wait(800);
    await go(t, 0, -1, 0);
    await go(t, 1, 1, 0);
    await guarded(t, 32);
    t.mark("guard");
    await nextTurn(t);
    await t.wait(700);
    await go(t, 0, 2, 0, { mark: "join", time: 550 });
    await go(t, 1, 1, 1);
    await guarded(t, 33);
    t.mark("guard");
    await nextTurn(t);
    await finish(t);
    await t.wait(1500);
  }),
  scene("coop-master-tether", "2인 달인 · 사슬 번개", 31, async (t) => {
    await local(t, {
      p1: { piece: "queen", x: -6, y: 0 },
      p2: { piece: "rook", x: 3, y: 0 },
      traits: { tether: 5 },
      mastered: ["tether"],
      enemies: [
        ...pawns([-3, 0], [0, -3], [3, -3], [6, 0]),
        ...at("rook", 2, [-2, 0], [0, 0], [2, 0], [1, -2], [3, -2], [5, 0]),
        ...at("queen", 2, [-1, 0], [1, 0], [2, -1], [3, -1], [4, 0]),
      ],
    });
    await t.roll();
    await t.wait(800);
    for (const [x, y] of [
      [-3, 0],
      [0, -3],
      [3, -3],
      [6, 0],
    ]) {
      await go(t, 0, x, y, { mark: "masterTether" });
      await t.wait(250);
    }
    await finish(t, 0);
    await t.wait(1600);
  }),
  scene("coop-master-resonance", "2인 달인 · 공명 폭발", 32, async (t) => {
    await local(t, {
      p1: { piece: "queen", x: -4, y: -2 },
      p2: { piece: "king", x: 4, y: 0 },
      traits: { resonance: 5 },
      mastered: ["resonance"],
      enemies: [
        ...pawns([-1, 1], [-1, -2]),
        ...at("rook", 2, [2, -2], [2, 2], [6, -2], [6, 2], [4, -2]),
        ...at("queen", 2, [1, 0], [7, 0], [4, 2]),
        ...at("knight", 2, [3, -1], [5, -1], [3, 1], [5, 1]),
        ...at("bishop", 2, [0, -3], [0, 3]),
      ],
    });
    await t.roll();
    await t.wait(900);
    await go(t, 0, -1, 1, { mark: "masterResonance", time: 500 });
    await t.wait(600);
    await go(t, 0, -1, -2, { mark: "masterResonance", time: 450 });
    await finish(t, 0);
    await t.wait(1900);
  }),
  scene("coop-master-pincer", "2인 달인 · 포위 섬멸", 33, async (t) => {
    // P1 dives through a swarm; six neighbours fall at every landing.
    const ring = (x, ...cells) => cells.map(([dx, dy]) => [x + dx, dy]);
    await local(t, {
      p1: { piece: "queen", x: -4, y: 0 },
      p2: { piece: "rook", x: -2, y: 3 },
      traits: { pincer: 5 },
      mastered: ["pincer"],
      enemies: [
        ...pawns([-1, 0], [2, 0], [5, 0]),
        ...at("rook", 2, ...ring(-1, [-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1])),
        ...at("knight", 2, ...ring(2, [0, -1], [0, 1], [1, -1], [1, 1], [0, -2], [0, 2])),
        ...at("queen", 2, ...ring(5, [0, -1], [0, 1], [1, -1], [1, 1], [0, -2], [0, 2])),
      ],
    });
    await t.roll();
    await t.wait(900);
    for (const x of [-1, 2, 5]) {
      await go(t, 0, x, 0, { mark: "masterPincer", time: 420 });
      await t.wait(350);
    }
    await finish(t, 0);
    await t.wait(1600);
  }),
  scene("coop-master-rally", "2인 달인 · 전군 집결", 34, async (t) => {
    // The queen strides six cells and crosses the whole board around P2.
    await local(t, {
      p1: { piece: "queen", x: -5, y: 2 },
      p2: { piece: "king", x: 0, y: 0 },
      traits: { rally: 5 },
      mastered: ["rally"],
      enemies: [...at("rook", 1, [1, 2], [-1, -2]), ...at("queen", 1, [5, -2], [3, 2]), ...at("knight", 1, [-3, 2])],
    });
    await t.roll();
    await t.wait(1000);
    for (const [x, y] of [
      [1, 2],
      [5, -2],
      [-1, -2],
      [3, 2],
      [-3, 2],
    ])
      await go(t, 0, x, y, { mark: "masterRally", time: 480 });
    await finish(t, 0);
    await t.wait(1500);
  }),
  scene("coop-master-join", "2인 달인 · 순간 합류", 35, async (t) => {
    // P2 keeps running and P1 is beside them again every single turn.
    await local(t, {
      p1: { piece: "king", x: -6, y: 1 },
      p2: { piece: "rook", x: 0, y: 0 },
      traits: { join: 5 },
      mastered: ["join"],
      enemies: [...at("king", 3, [-8, 0], [-8, 2]), ...at("pawn", 2, [-7, -2], [-7, 3])],
    });
    await t.roll();
    await t.wait(800);
    await go(t, 0, -1, 0, { mark: "join", time: 550 });
    await go(t, 1, 3, 0);
    await nextTurn(t);
    await go(t, 0, 3, -1, { mark: "join", time: 550 });
    await go(t, 1, 3, 3);
    await nextTurn(t);
    await go(t, 0, 4, 2, { mark: "join", time: 550 });
    await go(t, 1, 6, 3);
    await finish(t, 4);
    await nextTurn(t);
    await t.wait(1000);
  }),
  scene("coop-master-pin", "2인 달인 · 결박", 36, async (t) => {
    // Twelve pieces inside the band freeze; the ones outside keep coming.
    await local(t, {
      p1: { piece: "queen", x: -4, y: -2 },
      p2: { piece: "rook", x: 4, y: 2 },
      traits: { pin: 5 },
      mastered: ["pin"],
      enemies: [
        ...at("queen", 1, [-2, 0], [2, 0]),
        ...at("rook", 1, [-1, -1], [1, 1], [3, -1]),
        ...at("bishop", 1, [0, 1], [-3, 1]),
        ...at("knight", 1, [0, 0], [2, -1], [-2, -1]),
        ...at("king", 1, [1, -1], [-1, 1]),
        ...pawns([-9, -3], [-9, 3], [9, -3], [9, 1]),
      ],
    });
    await t.roll();
    await t.wait(900);
    await go(t, 0, -4, 0);
    await go(t, 1, 4, 0, { mark: "masterPin" });
    await nextTurn(t);
    t.mark("held");
    await t.wait(1100);
    for (const [x, y] of [
      [-3, 1],
      [-1, 1],
      [-1, -1],
      [1, 1],
      [1, -1],
    ])
      await go(t, 0, x, y, { mark: "kill", time: 300, pause: 60 });
    await finish(t, 11);
    await t.wait(1200);
  }),
  scene("coop-master-guard", "2인 달인 · 불굴의 수호", 37, async (t) => {
    // Saved from far away, and saved again three turns later.
    await local(t, {
      p1: { piece: "king", x: 0, y: 0 },
      p2: { piece: "queen", x: 5, y: 1 },
      traits: { guard: 5 },
      mastered: ["guard"],
      enemies: [...at("queen", 1, [-4, 0]), ...at("queen", 1, [-12, 0]), ...pawns([5, -2])],
    });
    await t.roll();
    await t.wait(700);
    await go(t, 0, -1, 0);
    await go(t, 1, 5, -2, { mark: "kill" });
    await go(t, 1, 4, -1, { pause: -300 });
    await guarded(t, 32);
    t.mark("guard");
    await nextTurn(t);
    await t.wait(600);
    await go(t, 0, 0, 0, { time: 220, pause: 0 });
    await go(t, 1, 4, 1, { pause: -300 });
    await nextTurn(t);
    await go(t, 0, 0, -1, { time: 220, pause: 0 });
    await go(t, 1, 4, 0, { pause: -300 });
    await nextTurn(t);
    await go(t, 0, 0, 0, { time: 220, pause: 0 });
    await go(t, 1, 5, 1, { pause: -300 });
    await guarded(t, 35);
    t.mark("guard");
    await nextTurn(t);
    await finish(t);
    await t.wait(1400);
  }),
  scene("coop-master-castling", "2인 달인 · 왕의 교대", 38, async (t) => {
    // Swap, fight three turns, swap again.
    await local(t, {
      p1: { piece: "king", x: -4, y: 0 },
      p2: { piece: "queen", x: 3, y: 0 },
      traits: { castling: 5 },
      mastered: ["castling"],
      enemies: [...pawns([-4, -3], [-7, 0], [-4, 3], [9, 0], [9, 2])],
    });
    await t.roll();
    await t.wait(800);
    await go(t, 0, 3, 0, { mark: "castling", time: 550 });
    await go(t, 1, -4, 3, { mark: "kill" });
    await go(t, 1, -7, 0, { mark: "kill" });
    await go(t, 1, -4, -3, { mark: "kill" });
    await go(t, 1, -4, -1, { pause: -300 });
    await nextTurn(t);
    await go(t, 0, 2, 0, { time: 220, pause: 0 });
    await go(t, 1, -4, 1, { pause: -300 });
    await nextTurn(t);
    await go(t, 0, 1, 0, { time: 220, pause: 0 });
    await go(t, 1, -4, 0, { pause: -300 });
    await nextTurn(t);
    t.mark("ready");
    await t.wait(350);
    await go(t, 0, -4, 0, { mark: "castling", time: 550 });
    await t.wait(600);
    await finish(t);
    await t.wait(1300);
  }),
  scene("coop-master-relay", "2인 달인 · 질주 계주", 39, async (t) => {
    // Seen from P2: the king runs four cells a step, six steps in a row.
    await local(t, {
      view: 1,
      p1: { piece: "queen", x: 7, y: 3 },
      p2: { piece: "king", x: 4, y: 2 },
      traits: { relay: 5 },
      mastered: ["relay"],
      enemies: [
        ...pawns([7, 0]),
        ...at("rook", 1, [4, -2], [0, 2]),
        ...at("knight", 1, [0, -2], [-4, 2]),
        ...at("queen", 1, [-4, -2], [-8, 2]),
      ],
    });
    await t.roll();
    await t.wait(800);
    await go(t, 0, 7, 0, { mark: "masterRelay" });
    await go(t, 0, 7, 2);
    await nextTurn(t, 1);
    t.mark("longer");
    await t.wait(700);
    for (const [x, y] of [
      [4, -2],
      [0, 2],
      [0, -2],
      [-4, 2],
      [-4, -2],
      [-8, 2],
    ])
      await go(t, 1, x, y, { mark: "kill", time: 330, pause: 60 });
    await finish(t, 0);
    await t.wait(1400);
  }),
];
