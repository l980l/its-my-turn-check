// Runs in every frame before the game. Replaces time, randomness and the network, so a
// recording is stepped frame by frame and never touches the live server.
(() => {
  let shared = null;
  try {
    if (window.parent !== window) shared = window.parent.__clock || null;
  } catch (_) {}
  const real = { raf: window.requestAnimationFrame.bind(window), fetch: window.fetch.bind(window), now: Date.now() };
  const clock = shared || {
    now: 1000,
    seq: 0,
    timers: new Map(),
    rafs: new Map(),
    windows: [],
    sounds: [],
    seed: 1,
    anims: new WeakMap(),
    epoch: Date.UTC(2026, 11, 26, 3),
    random() {
      let t = (this.seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    step(ms) {
      const target = this.now + ms;
      for (let guard = 0; guard < 5000; guard++) {
        let next = null;
        for (const t of this.timers.values())
          if (t.at <= target && (!next || t.at < next.at || (t.at === next.at && t.id < next.id))) next = t;
        if (!next) break;
        this.now = Math.max(this.now, next.at);
        if (next.every != null) next.at = this.now + Math.max(1, next.every);
        else this.timers.delete(next.id);
        try {
          next.fn(...next.args);
        } catch (e) {
          console.error("timer", e);
        }
      }
      this.now = target;
      const due = [...this.rafs.values()];
      this.rafs.clear();
      for (const fn of due)
        try {
          fn(this.now);
        } catch (e) {
          console.error("raf", e);
        }
      for (const w of this.windows) {
        try {
          this.animate(w.document, ms);
        } catch (_) {}
      }
    },
    // CSS animations and transitions follow the same clock.
    animate(doc, ms) {
      for (const a of doc.getAnimations()) {
        let time = this.anims.get(a);
        if (time === undefined) {
          time = 0;
          a.pause();
        } else time += ms;
        this.anims.set(a, time);
        const end = a.effect?.getComputedTiming().endTime;
        if (Number.isFinite(Number(end)) && time >= end) a.finish();
        else a.currentTime = time;
      }
    },
  };
  window.__clock = clock;
  clock.windows.push(window);
  const timer =
    (every) =>
    (fn, ms = 0, ...args) => {
      const id = ++clock.seq;
      if (typeof fn === "function")
        clock.timers.set(id, {
          id,
          fn,
          args,
          at: clock.now + Math.max(0, Number(ms) || 0),
          every: every ? Number(ms) || 0 : null,
        });
      return id;
    };
  window.setTimeout = timer(false);
  window.setInterval = timer(true);
  window.clearTimeout = window.clearInterval = (id) => {
    clock.timers.delete(id);
  };
  window.requestAnimationFrame = (fn) => {
    const id = ++clock.seq;
    clock.rafs.set(id, fn);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    clock.rafs.delete(id);
  };
  performance.now = () => clock.now;
  Date.now = () => clock.epoch + clock.now;
  Math.random = () => clock.random();

  // Example ranking rows: no real player's name or score is ever shown.
  const en = window.__lang === "en";
  const NAMES = en
    ? [
        "CheckMaker",
        "RookAndRoll",
        "KnightWalker",
        "PawnStorm",
        "BishopsPath",
        "GambitFan",
        "CastleCrafter",
        "Turntable",
        "KingMe",
        "Promotion",
        "Endgame",
        "Stalemate",
      ]
    : [
        "체크메이커",
        "룩앤롤",
        "나이트워커",
        "폰스타",
        "비숍의길",
        "퀸즈갬빗러",
        "캐슬링장인",
        "턴테이블",
        "킹받네",
        "프로모션",
        "엔드게임",
        "스테일메이트",
      ];
  const SAY = en
    ? [
        "Just watch the boss warning lines",
        "Try Shockwave + Echo Blade",
        "60 turns with a Knight!",
        "Don’t trust wormholes",
        "Kill streaks are the best",
        "",
        "Always find the SAFE tile",
        "",
        "King’s ×2 is so good",
        "",
        "",
        "One more run…",
      ]
    : [
        "보스 예고선만 보면 됩니다",
        "충격파 + 잔향검 추천",
        "나이트로 60턴!",
        "웜홀에 속지 마세요",
        "연속 수가 최고예요",
        "",
        "SAFE 칸 꼭 확인",
        "",
        "킹 배율 2배 꿀",
        "",
        "",
        "한 판만 더…",
      ];
  const PIECES = ["queen", "rook", "knight", "bishop", "king"];
  const rows = (coop, piece) =>
    NAMES.map((name, i) =>
      coop
        ? {
            name1: name,
            name2: NAMES[(i + 5) % 12],
            piece1: PIECES[i % 5],
            piece2: PIECES[(i + 2) % 5],
            score: 412000 - i * 27350,
            wave: 142 - i * 7,
            created_at: `2026-12-${String(24 - i).padStart(2, "0")}T09:00:00Z`,
          }
        : {
            name,
            piece: piece || PIECES[(i * 3) % 5],
            score: 684500 - i * 41250,
            message: SAY[i],
            created_at: `2026-12-${String(25 - i).padStart(2, "0")}T09:00:00Z`,
          },
    );
  window.fetch = async (input, options = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url, location.href);
    if (url.origin === location.origin) return real.fetch(input, options);
    const reply = (body, headers = {}) => new Response(JSON.stringify(body), { status: 200, headers });
    if (url.pathname.includes("/functions/v1/")) return reply({ runId: "sample", runToken: "sample", ok: true });
    let list = rows(url.pathname.includes("coop"), url.searchParams.get("piece")?.slice(3));
    const above = url.searchParams.get("score");
    if (above?.startsWith("gt.")) list = list.filter((r) => r.score > Number(above.slice(3)));
    const from = Number(url.searchParams.get("offset")) || 0;
    const size = Number(url.searchParams.get("limit")) || list.length;
    return reply(list.slice(from, from + size), { "content-range": `${from}-${from + size - 1}/${list.length}` });
  };
  // Two recorded tabs play one online match over a local channel. `__offline = true` drops this tab.
  window.supabase = {
    createClient: () => ({
      channel(name) {
        const bus = new BroadcastChannel(name);
        const on = [];
        bus.onmessage = (e) =>
          setTimeout(() => {
            if (!window.__offline)
              for (const [event, fn] of on) if (event === e.data.event) fn({ payload: e.data.payload });
          }, 14);
        return {
          on(_, f, fn) {
            on.push([f.event, fn]);
            return this;
          },
          subscribe(fn) {
            setTimeout(() => fn("SUBSCRIBED"), 20);
            return this;
          },
          send(m) {
            if (!window.__offline) bus.postMessage(m);
            return Promise.resolve("ok");
          },
          unsubscribe() {
            bus.close();
          },
        };
      },
    }),
  };

  // The lobby's DEV button is not part of the public game.
  document.addEventListener("DOMContentLoaded", () => {
    const b = document.querySelector("#devButton");
    if (b) b.style.visibility = "hidden";
  });

  // A canvas or element point in page pixels; `frame` is an iframe selector for co-op boards.
  const winOf = (frame) => (frame ? document.querySelector(frame).contentWindow : window);
  window.__cellPoint = (x, y, frame) => {
    const w = winOf(frame);
    const r = w.document.querySelector("#game").getBoundingClientRect();
    const centre = w.__G.pos(x, y);
    const f = frame && document.querySelector(frame).getBoundingClientRect();
    const k = f ? f.width / w.innerWidth : 1;
    // An edge arrow over a half-visible cell takes the click, so aim beside it but still in the cell.
    const s = w.__G.size() * 0.36;
    const arrows = w.__G.edgeMoveTargets();
    const clear = (p) =>
      p.x > 4 &&
      p.y > 4 &&
      p.x < r.width - 4 &&
      p.y < r.height - 4 &&
      arrows.every((arrow) => Math.hypot(arrow.x - p.x, arrow.y - p.y) > 18);
    const q = clear(centre)
      ? centre
      : [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ]
          .map(([dx, dy]) => ({ x: centre.x + dx * s, y: centre.y + dy * s }))
          .find(clear) || centre;
    return { x: (f ? f.left : 0) + (r.left + q.x) * k, y: (f ? f.top : 0) + (r.top + q.y) * k };
  };
  window.__elPoint = (selector, frame) => {
    const w = winOf(frame);
    const el = typeof selector === "string" ? w.document.querySelector(selector) : selector;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const f = frame && document.querySelector(frame).getBoundingClientRect();
    const k = f ? f.width / w.innerWidth : 1;
    return r.width
      ? { x: (f ? f.left : 0) + (r.left + r.width / 2) * k, y: (f ? f.top : 0) + (r.top + r.height / 2) * k }
      : null;
  };
  // Solo: put the board in a chosen state. See video/scenes/README.md for the options.
  window.__stage = (o = {}) => {
    const S = window.__S;
    const G = window.__G;
    const $ = (s) => document.querySelector(s);
    if (o.fresh !== false) {
      localStorage.setItem("its-my-turn-tutorial-seen", "1");
      G.reset();
      S.running = true;
      $("#startScreen").classList.add("hidden");
      $("#gameOverScreen").classList.add("hidden");
      $("#devBar").classList.add("hidden");
      S.enemies = [];
      S.grace = 0;
      S.beat = o.beat ?? 0.45;
      G.startBgm();
      S.startPiece = o.piece || "queen";
      S.player.piece = o.piece || "queen";
    }
    const p = S.player;
    if (o.piece) p.piece = S.startPiece = o.piece;
    if (o.player) Object.assign(p, o.player);
    if (o.level) p.rank = o.level - 1;
    if (o.xp != null) p.xp = o.xp;
    if (o.traits) {
      p.traits = Object.keys(o.traits);
      p.traitLevels = { ...o.traits };
    }
    if (o.mastered)
      for (const id of o.mastered) {
        p.mastered[id] = true;
        p.traitLevels[id] = 5;
      }
    if (o.enemies)
      S.enemies = o.enemies.map((e) => ({
        face: { x: 0, y: 1 },
        hp: 1,
        type: "pawn",
        ...e,
        maxHp: e.maxHp || e.hp || 1,
        enemyTraits: e.traits || [],
        trait: e.traits?.[0] || null,
        splitsLeft: e.traits?.includes("split") ? 2 : 0,
      }));
    if (o.items) S.items = o.items.map((i) => ({ life: 99, ...i }));
    if (o.terrain) S.terrain = o.terrain.map((t) => ({ ...t }));
    for (const key of [
      "wave",
      "score",
      "kills",
      "grace",
      "beat",
      "riskBeats",
      "elapsedPlaySeconds",
      "invincibleBeats",
      "rangeBoostMoves",
      "extendedMoves",
    ])
      if (o[key] != null) S[key] = o[key];
    window.__noSpawn = o.noSpawn ?? true;
    S.camera = { x: p.x, y: p.y };
    // Traits set here were not earned on screen, so do not announce them.
    if (o.quiet !== false) {
      S.discoveredSynergies = window.TraitSystem.activeSynergies(p.traits).map((s) => s.id);
      S.growthNotices = [];
      S.growthNoticeActive = null;
      $("#growthNotice").classList.add("hidden");
    }
    if (o.boss) {
      const k = o.boss;
      G.spawnBoss(k.kind || k);
      const b = G.boss();
      if (b && typeof k === "object") {
        const { kind, ...rest } = k;
        Object.assign(b, rest);
      }
    }
    G.fitBoard(true);
    if (o.phase === "enemy") {
      S.phase = "enemy";
      S.elapsed = 0;
      G.moves();
    } else G.beginPlayerTurn();
    G.hud();
  };
})();
