// Shared helpers for the combat scenes. Every scene checks what it filmed and throws when it went wrong.

// A normal mid-run HUD: high level so XP never opens a card. From turn 61 nothing new (contract, boss, terrain) is due until 66.
export const BASE = { level: 20, xp: 6, wave: 61, score: 118400, kills: 161 };

export const at = (x, y, cells, extra = {}) =>
  cells.map(([dx, dy, type = "pawn", hp = 1]) => ({ x: x + dx, y: y + dy, type, hp, ...extra }));

export async function stage(t, options, setup = "") {
  await t.ev(`document.querySelector("#comboToast").classList.remove("show")`);
  await t.stage({ ...BASE, ...options });
  if (setup) await t.ev(`(() => { const S = __S, G = __G, p = S.player; ${setup}; G.moves(); G.hud(); })()`);
}
export async function open(t, options, setup) {
  await stage(t, options, setup);
  await t.cursor();
  // A new status chip resizes the canvas after it was drawn, which leaves one blank frame. Draw again right after the game's own observer.
  await t.ev(
    `new ResizeObserver(() => __G.draw()).observe(document.querySelector("#xpProgress").closest(".hud")), true`,
  );
  await t.wait(400);
  await t.roll();
}
export async function check(t, expression, message) {
  if (!(await t.ev(`Boolean((() => { const S = __S, G = __G, p = S.player; return ${expression}; })())`)))
    throw new Error(
      `${message} ${JSON.stringify(await t.ev(`({phase:__S.phase,wave:__S.wave,chain:__S.chain,xp:__S.player.xp,at:[__S.player.x,__S.player.y],enemies:__S.enemies.map(e=>[e.x,e.y,e.type,e.hp].join(" "))})`))}`,
    );
}
export const alive = (t) =>
  check(t, `!["captured","dead","rewind","upgrade"].includes(S.phase) && S.running`, "the run was interrupted");
const count = (t) => t.ev("__S.enemies.length");

// Click a cell. `gone` is how many enemies must disappear.
export async function hit(t, x, y, { mark, gone, rest = 260, time = 380 } = {}) {
  const before = await count(t);
  await check(
    t,
    `S.phase === "player" && S.moves.some((m) => m.x === ${x} && m.y === ${y})`,
    `cannot move to ${x},${y}`,
  );
  await t.clickCell(x, y, { time });
  if (mark) t.mark(mark);
  await t.wait(34);
  if (gone != null) {
    const left = before - (await count(t));
    if (left !== gone) throw new Error(`at ${x},${y} expected ${gone} gone, got ${left}`);
  }
  await t.wait(rest);
}
// A move that ends the turn, then the enemy turn.
export async function pass(t, x, y, { mark, enemyMark, rest = 300, time = 380 } = {}) {
  const wave = await t.ev("__S.wave");
  await hit(t, x, y, { mark, rest: 0, time });
  await t.until(`__S.wave > ${wave} && __S.phase !== "enemy"`, 4000);
  if (enemyMark) t.mark(enemyMark);
  await alive(t);
  await t.wait(rest);
}
// Same board twice: Lv. 1, then Lv. 5.
export function compare(id, title, { traits, options, setup, act, seed = 7, hold = 1150 }) {
  const trait = id.replace("trait-", "");
  return {
    id,
    title,
    seed,
    view: "close",
    async run(t) {
      for (const level of [1, 5]) {
        const o = { ...options, traits: traits ? traits(level) : { [trait]: level } };
        if (level === 1) await open(t, o, setup);
        else await stage(t, o, setup);
        t.mark(`lv${level}`);
        await t.wait(650);
        await act(t, level);
        await t.wait(hold);
        await alive(t);
      }
    },
  };
}
export const scene = (id, title, options, act, { setup, seed = 7, lead = 600, hold = 1100 } = {}) => ({
  id,
  title,
  seed,
  view: "close",
  async run(t) {
    await open(t, options, setup);
    await t.wait(lead);
    await act(t);
    await t.wait(hold);
    await alive(t);
  },
});

// The capture whose trait strikes reach the most enemies, worked out with the game's own rules.
const BEST = `(() => { const S = __S, G = __G, p = S.player, T = TraitSystem; let best = null;
  const direct = Math.max(1, ...p.traits.map((id) => T.atLevel(id, p.traitLevels[id], Boolean(p.mastered[id])).rule.directDamage || 1));
  for (const e of S.enemies) { if (e.boss || e.hp > direct || !S.moves.some((m) => m.x === e.x && m.y === e.y)) continue;
    const rest = S.enemies.filter((o) => o !== e && !EnemyTraits.isProtected(o, S.enemies));
    const r = T.resolve(p.traits, { from: { x: p.x, y: p.y }, to: { x: e.x, y: e.y }, directKill: true, directKills: p.directKills + 1, chain: S.chain + 1, wave: S.wave, enemies: rest, isWall: G.isWall }, JSON.parse(JSON.stringify(p.traitMemory || {})), p.traitLevels, p.mastered);
    const value = r.targets.length * 10 - Math.hypot(e.x - p.x, e.y - p.y) - Math.abs(e.y) * .1; if (!best || value > best.value) best = { x: e.x, y: e.y, value, targets: r.targets.length }; }
  return best; })()`;
export async function sweep(t, n, { rest = 220, time = 300, mark = "strike" } = {}) {
  let done = 0;
  for (; done < n; done++) {
    const m = await t.ev(BEST);
    if (!m) break;
    await hit(t, m.x, m.y, { rest, time, mark: mark + (done + 1) });
  }
  return done;
}
// An empty cell where neither the boss line nor any enemy can reach the player next turn.
// `after` scores the choice: "strike" wants the boss in reach once its core opens.
export function safeMove(t, want = "near") {
  return t.ev(`(() => { const S = __S, G = __G, p = S.player, b = G.boss(), home = { x: p.x, y: p.y }; let best = null;
    const cells = S.moves.filter((m) => !S.enemies.some((e) => e.x === m.x && e.y === m.y) && !G.terrainAt(m.x, m.y) && !S.items.some((i) => i.x === m.x && i.y === m.y));
    for (const m of cells) {
      if (b && G.bossHits(b, m)) continue;
      if (G.projectedEnemyCapture(m)) continue;
      let value = -Math.hypot(m.x - home.x, m.y - home.y) * .2;
      if (b) { const phase = b.bossPhase, d = Math.max(Math.abs(m.x - b.x), Math.abs(m.y - b.y)), dy = Math.abs(m.y - b.y);
        if (${JSON.stringify(want)} === "strike") { b.bossPhase = "vulnerable"; p.x = m.x; p.y = m.y; G.moves(); if (S.moves.some((q) => q.x === b.x && q.y === b.y)) value += 10; b.bossPhase = phase; p.x = home.x; p.y = home.y; G.moves(); value -= Math.max(0, 2 - d) + Math.max(0, dy - 3); }
        else value += d >= 2 && d <= 3 ? 5 - dy * .3 : 0;
        if (phase === "sanctuary" && b.anchors?.some((c) => c.x === m.x && c.y === m.y)) value += 20; }
      if (!best || value > best.value) best = { x: m.x, y: m.y, value };
    }
    return best; })()`);
}
export async function retreat(t, options = {}, want) {
  const m = await safeMove(t, want);
  if (!m)
    throw new Error(
      `no safe move ${JSON.stringify(await t.ev("({p:[__S.player.x,__S.player.y],moves:__S.moves.length})"))}`,
    );
  await pass(t, m.x, m.y, options);
}
// Dodge, wait for the core, strike, until the boss falls.
export async function bossFight(t, limit = 24) {
  let hits = 0;
  let dodges = 0;
  for (let i = 0; i < limit; i++) {
    const b = await t.ev(
      `(() => { const b = __G.boss(); return b && { x: b.x, y: b.y, hp: b.hp, phase: b.bossPhase, rage: Boolean(b.rageAxis), open: __S.moves.some((m) => m.x === b.x && m.y === b.y) }; })()`,
    );
    if (!b) {
      await alive(t);
      return { hits, dodges };
    }
    if (b.phase === "vulnerable" && b.open) {
      hits++;
      await t.wait(120);
      await hit(t, b.x, b.y, { mark: b.hp === 1 ? "kill" : `hit${hits}`, rest: 550 });
      continue;
    }
    if (b.phase === "sealed") {
      const m = await t.ev(BEST);
      if (!m) {
        await retreat(t, { rest: 250 });
        continue;
      }
      await hit(t, m.x, m.y, { mark: `seal${i + 1}`, rest: 240 });
      continue;
    }
    if (b.phase === "telegraph" || b.phase === "sanctuary") {
      dodges++;
      t.mark((b.rage ? "rage" : "telegraph") + dodges);
      await t.wait(650);
      await retreat(t, { mark: `dodge${dodges}`, enemyMark: `open${dodges}`, rest: 350 }, "strike");
      continue;
    }
    await retreat(t, { rest: 250 });
  }
  throw new Error("the boss survived");
}
