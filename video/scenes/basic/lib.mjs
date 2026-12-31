// Shared helpers for the basic scenes.
const FRAME = 1000 / 60;

// Real AUTO runs. `seed` and `from` were picked with scout(): the run stays alive for `seconds`.
// The game first plays unseen up to turn `from`, so the board, terrain and enemies are natural.
export const RUNS = {
  early: {
    seconds: 34.9,
    delay: 0.62,
    pick: 1.6,
    stage: {
      piece: "queen",
      wave: 0,
      grace: 3,
      noSpawn: false,
      enemies: [
        { x: 0, y: -6 },
        { x: -2, y: -7 },
      ],
    },
  },
  mid: {
    seconds: 34.5,
    delay: 0.62,
    pick: 1.6,
    from: 29,
    stage: {
      piece: "queen",
      wave: 20,
      score: 21400,
      level: 7,
      elapsedPlaySeconds: 900,
      noSpawn: false,
      traits: { shockwave: 1, magnet: 1, echoBlade: 1 },
    },
  },
  late: {
    seconds: 38,
    delay: 0.62,
    pick: 1.6,
    from: 90,
    stage: {
      piece: "queen",
      wave: 80,
      score: 236500,
      level: 21,
      elapsedPlaySeconds: 2700,
      noSpawn: false,
      traits: { shockwave: 5, diagonalBurst: 4, magnet: 4, chainSpark: 3, echoBlade: 4, longStride: 3 },
      mastered: ["shockwave"],
    },
  },
  portrait: {
    seconds: 17,
    delay: 0.62,
    pick: 1.6,
    from: 12,
    stage: {
      piece: "queen",
      wave: 6,
      score: 2600,
      level: 3,
      elapsedPlaySeconds: 500,
      noSpawn: false,
      traits: { shockwave: 1, magnet: 1 },
    },
  },
  landscape: {
    seconds: 16,
    delay: 0.62,
    pick: 1.6,
    from: 42,
    stage: {
      piece: "queen",
      wave: 34,
      score: 64200,
      level: 12,
      elapsedPlaySeconds: 1200,
      noSpawn: false,
      traits: { shockwave: 3, diagonalBurst: 2, magnet: 2, chainSpark: 2, echoBlade: 2 },
    },
  },
};

const prepare = `((run, seed) => {
  __clock.seed = seed; __stage(run.stage); __S.autoPlay = true; __autoDelay = run.delay; __autoPick = run.pick;
  for (let i = 0; run.from && i < 12000; i++) { if (!__S.running || ["captured", "dead", "rewind"].includes(__S.phase)) return false; if (__S.wave >= run.from && __S.phase === "player") break; __clock.step(${FRAME}); }
  return true;
})`;
const look =
  "[__S.kills, __S.wave, __S.player.rank, __S.phase, __S.chain, Boolean(__G.boss()), __S.score, __S.player.traits.length]";

// Every seed is simulated without pictures; the best survivors are printed.
export async function scout(t, run, from, count) {
  const out = [];
  // Pictures and CSS animation do not change the game, so scouting skips them.
  await t.ev(
    `(() => { __clock.windows = []; const P = CanvasRenderingContext2D.prototype; for (const k of ["fill", "stroke", "fillRect", "strokeRect", "clearRect", "fillText", "strokeText", "drawImage", "arc", "clip"]) P[k] = () => {}; })()`,
  );
  const stop = Date.now() + 50000;
  for (let seed = from; seed < from + count && Date.now() < stop; seed++)
    out.push(
      await t.ev(`((run) => {
    if (!${prepare}(run, ${seed})) return null;
    const S = __S, at = { kills: S.kills, score: S.score, rank: S.player.rank, wave: S.wave }, chains = [], kinds = new Set(); let peak = 0, cards = 0, risk = 0, bossSeen = 0, bossKill = 0, had = false, late = S.enemies.length, death = 0, last = S.phase, idle = 0, quiet = 0, k = S.kills;
    for (let i = 0; i < (run.seconds + 2.5) * 60; i++) {
      __clock.step(${FRAME});
      if (["captured", "dead", "rewind"].includes(S.phase)) return null;
      if (S.chain < peak) { if (peak > 1) chains.push(peak); peak = 0; } peak = Math.max(peak, S.chain);
      if (S.phase !== last) { if (S.phase === "upgrade") cards++; if (S.phase === "risk") risk++; last = S.phase; }
      if (S.kills > k) { k = S.kills; quiet = 0; } else idle = Math.max(idle, ++quiet);
      const b = __G.boss(); if (b) { had = true; bossSeen = 1; } else if (had) { had = false; bossKill++; }
    }
    return { seed: ${seed}, kills: S.kills - at.kills, chains: chains.sort((a, b) => b - a).slice(0, 8), cards, risk, bossSeen, bossKill, idle: +(idle / 60).toFixed(1), waves: at.wave + "-" + S.wave, start: late, enemies: S.enemies.length, rank: S.player.rank + 1, traits: S.player.traits.length, score: S.score };
  })(${JSON.stringify(run)})`),
    );
  const good = out.filter(Boolean);
  const sum = (r) =>
    r.kills +
    r.chains.reduce((a, b) => a + b * b, 0) * 0.35 +
    r.bossKill * 12 +
    r.bossSeen * 2 -
    r.idle * 1.2 -
    r.risk * 2;
  console.log(`${good.length}/${out.length} alive`);
  for (const r of good.sort((a, b) => sum(b) - sum(a)).slice(0, 7)) console.log(sum(r).toFixed(0), JSON.stringify(r));
}

export async function startRun(t, run, seed) {
  await t.stage(run.stage);
  await t.wait(700); // lets the menu fade out before the real start
  if (!(await t.ev(`${prepare}(${JSON.stringify(run)}, ${seed})`))) throw new Error("the run died before the scene");
}
// Plays on for `seconds`, marking kills, chains, cards and bosses. Stops at once if the player is caught.
export async function playOn(t, seconds, each) {
  let old = await t.ev(look);
  for (let i = Math.round(seconds * t.fps); i > 0; i--) {
    await t.frame();
    const now = await t.ev(look);
    if (["captured", "dead", "rewind"].includes(now[3])) throw new Error(`caught at turn ${now[1]}`);
    if (now[0] > old[0]) t.mark(`kill x${Math.max(now[4], 1)}`);
    if (now[3] !== old[3] && now[3] === "upgrade") t.mark("cards");
    if (now[3] !== old[3] && now[3] === "risk") t.mark("contract");
    if (now[2] > old[2]) t.mark(`levelup ${now[2] + 1}`);
    if (now[5] !== old[5]) t.mark(now[5] ? "boss" : "boss down");
    old = now;
    if (each) await each(now);
  }
}
// Quiet, survivable cells from here; the first is the one closest to `toward`.
export const safeCell = (t, toward = [0, 0]) =>
  t.ev(`(() => {
  const S = __S, d = (m) => Math.hypot(m.x - ${toward[0]}, m.y - ${toward[1]});
  const m = S.moves.filter((m) => !S.enemies.some((e) => e.x === m.x && e.y === m.y) && !__G.projectedEnemyCapture(m)).sort((a, b) => d(a) - d(b))[0]; return m && [m.x, m.y];
})()`);
// Waits for the next own turn, or fails if the player was caught.
export async function myTurn(t) {
  await t.until("['player','captured','dead'].includes(__S.phase)");
  if ((await t.ev("__S.phase")) !== "player") throw new Error("caught");
}
