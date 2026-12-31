// Two-player traits: each board is laid out so that one trait does the work.
import { at, finish, go, local, nextTurn, pawns } from "./lib.mjs";
const scene = (id, title, seed, run) => ({ id, title, seed, page: "coop", view: "close", run });
export default [
  scene("coop-trait-tether", "2인 특성 · 연결선", 3, async (t) => {
    // P1 circles P2; every stop lines up with P2, so the line between them sweeps the board.
    await local(t, {
      p1: { piece: "queen", x: -5, y: 0 },
      p2: { piece: "rook", x: 1, y: 0 },
      traits: { tether: 1 },
      enemies: pawns(
        [-2, 0],
        [-1, 0],
        [0, 0],
        [1, -3],
        [1, -2],
        [1, -1],
        [4, 0],
        [3, 0],
        [2, 0],
        [1, 3],
        [1, 2],
        [1, 1],
      ),
    });
    await t.roll();
    await t.wait(700);
    await go(t, 0, -2, 0, { mark: "tether" });
    await t.wait(250);
    await go(t, 0, 1, -3, { mark: "tether" });
    await t.wait(200);
    await go(t, 0, 4, 0, { mark: "tether" });
    await t.wait(200);
    await go(t, 0, 1, 3, { mark: "tether" });
    await finish(t, 0);
    await t.wait(1500);
  }),
  scene("coop-trait-resonance", "2인 특성 · 공명 파동", 4, async (t) => {
    // P2 is surrounded; P1's kills far away clear the ring two at a time.
    await local(t, {
      p1: { piece: "knight", x: -5, y: 1 },
      p2: { piece: "rook", x: 3, y: 0 },
      traits: { resonance: 1 },
      enemies: [
        ...pawns([-4, -1], [-2, -2], [-1, 0], [-2, 2]),
        ...pawns([2, -1], [2, 0], [2, 1], [3, -1], [3, 1], [4, -1], [4, 0], [4, 1]),
      ],
    });
    await t.roll();
    await t.wait(800);
    for (const [x, y] of [
      [-4, -1],
      [-2, -2],
      [-1, 0],
      [-2, 2],
    ]) {
      await go(t, 0, x, y, { mark: "resonance" });
      await t.wait(200);
    }
    await finish(t, 0);
    await t.wait(1400);
  }),
  scene("coop-trait-pincer", "2인 특성 · 협공 일격", 5, async (t) => {
    // P1 rides around P2; each landing also takes the enemy beside it.
    await local(t, {
      p1: { piece: "knight", x: -4, y: 1 },
      p2: { piece: "king", x: 0, y: 0 },
      traits: { pincer: 1 },
      enemies: [
        ...pawns([-2, 0], [-1, 2], [1, 1], [2, -1], [0, -2]),
        ...at("rook", 1, [-3, -1], [-2, 3], [2, 2], [3, -1], [0, -3]),
      ],
    });
    await t.roll();
    await t.wait(700);
    for (const [x, y] of [
      [-2, 0],
      [-1, 2],
      [1, 1],
      [2, -1],
      [0, -2],
    ]) {
      await go(t, 0, x, y, { mark: "pincer", time: 330 });
      await t.wait(120);
    }
    await finish(t, 0);
    await t.wait(1400);
  }),
  scene("coop-trait-rally", "2인 특성 · 집결", 6, async (t) => {
    // Far from P2 the king reaches one cell; four cells away it reaches two.
    await local(t, {
      p1: { piece: "king", x: -5, y: 1 },
      p2: { piece: "rook", x: 0, y: 0 },
      traits: { rally: 1 },
      enemies: pawns([-4, 1], [-2, -1], [0, -3], [2, -1], [2, 1]),
    });
    await t.roll();
    await t.wait(900);
    await go(t, 0, -4, 1, { mark: "kill" });
    await nextTurn(t);
    t.mark("rally");
    await t.wait(700);
    for (const [x, y] of [
      [-2, -1],
      [0, -3],
      [2, -1],
      [2, 1],
    ]) {
      await go(t, 0, x, y, { mark: "rally-kill", time: 340 });
      await t.wait(120);
    }
    await finish(t, 0);
    await t.wait(1400);
  }),
  scene("coop-trait-join", "2인 특성 · 합류", 7, async (t) => {
    // P1 is cornered, jumps to P2's side in one move, and P2 clears the way there.
    await local(t, {
      p1: { piece: "king", x: -6, y: 0 },
      p2: { piece: "queen", x: 2, y: 0 },
      traits: { join: 1 },
      enemies: [
        ...at("queen", 3, [-8, -2], [-8, 2]),
        ...at("rook", 2, [-9, 0], [-6, -3], [-6, 3]),
        ...pawns([5, -3], [5, 0], [2, 3]),
      ],
    });
    await t.roll();
    await t.wait(1100);
    await go(t, 0, 1, 1, { mark: "join", time: 700 });
    await t.wait(500);
    await go(t, 1, 5, -3, { mark: "kill" });
    await go(t, 1, 5, 0, { mark: "kill" });
    await go(t, 1, 2, 3, { mark: "kill" });
    await finish(t, 5);
    await t.wait(1300);
  }),
  scene("coop-trait-pin", "2인 특성 · 핀", 8, async (t) => {
    // Two strong pieces are caught between P1 and P2; only the others move on the enemy turn.
    await local(t, {
      p1: { piece: "rook", x: -1, y: 2 },
      p2: { piece: "rook", x: 2, y: -2 },
      traits: { pin: 1 },
      enemies: [...at("queen", 1, [0, 0]), ...at("rook", 1, [1, 0]), ...pawns([-6, -2], [-6, 1], [7, 2], [7, -1])],
    });
    await t.roll();
    await t.wait(900);
    await go(t, 0, -1, 0);
    await go(t, 1, 2, 0, { mark: "pin" });
    await nextTurn(t);
    t.mark("held");
    await t.wait(1000);
    await go(t, 0, 0, 0, { mark: "kill" });
    await go(t, 0, 1, 0, { mark: "kill" });
    await finish(t, 4);
    await t.wait(1300);
  }),
  scene("coop-trait-guard", "2인 특성 · 수호", 9, async (t) => {
    // The queen reaches P1, and P2 takes it before P1 falls.
    await local(t, {
      p1: { piece: "queen", x: -1, y: 2 },
      p2: { piece: "rook", x: 2, y: 2 },
      traits: { guard: 1 },
      enemies: [...at("queen", 1, [-3, 1]), ...pawns([-4, -3], [6, -2])],
    });
    await t.roll();
    await t.wait(800);
    await go(t, 0, 0, 1);
    await go(t, 1, 2, 1);
    await t.until('document.querySelector("#coopFrame0").contentWindow.__S.coopGuardedAt');
    t.mark("guard");
    await t.wait(1700);
    await go(t, 0, -3, -2, { mark: "kill" });
    await finish(t, 1);
    await t.wait(1200);
  }),
  scene("coop-trait-castling", "2인 특성 · 캐슬링", 10, async (t) => {
    // The king stands where a queen is needed: swap, and P2 clears the board from there.
    await local(t, {
      p1: { piece: "king", x: -4, y: 0 },
      p2: { piece: "queen", x: 3, y: 0 },
      traits: { castling: 1 },
      enemies: [...pawns([-7, 0], [-4, -3], [-1, 0], [-4, 3]), ...at("rook", 1, [-7, -3])],
    });
    await t.roll();
    await t.wait(1000);
    await go(t, 0, 3, 0, { mark: "castling", time: 650 });
    await t.wait(400);
    for (const [x, y] of [
      [-1, 0],
      [-4, 3],
      [-7, 0],
      [-7, -3],
      [-4, -3],
    ])
      await go(t, 1, x, y, { mark: "kill" });
    await finish(t, 0);
    await t.wait(1300);
  }),
  // Seen from P2: P1's kill lengthens P2's next move.
  scene("coop-trait-relay", "2인 특성 · 릴레이", 11, async (t) => {
    await local(t, {
      view: 1,
      p1: { piece: "queen", x: -4, y: -1 },
      p2: { piece: "king", x: 1, y: 1 },
      traits: { relay: 1 },
      enemies: pawns([-4, 2], [3, -1], [4, -2]),
    });
    await t.roll();
    await t.wait(900);
    await go(t, 0, -4, 2, { mark: "relay" });
    await go(t, 0, -2, 2);
    await nextTurn(t, 1);
    t.mark("longer");
    await t.wait(900);
    await go(t, 1, 3, -1, { mark: "kill", time: 550 });
    await go(t, 1, 4, -2, { mark: "kill" });
    await finish(t, 0);
    await t.wait(1300);
  }),
];
