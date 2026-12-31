const assert = require("node:assert/strict");
const { createGameHarness } = require("./game-harness.cjs");

// Settings: the player picks the music. The built-in tune is the default; other songs are files fetched only when picked.
const KEY = "its-my-turn-bgm-v1";
const node = () => ({
  gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} },
  connect: (to) => to,
});
function setup(saved = {}, { ok = true } = {}) {
  const store = { ...saved };
  const fetched = [];
  const sources = [];
  const timers = [];
  const notes = { count: 0 };
  class AudioContext {
    constructor() {
      this.currentTime = 0;
      this.state = "running";
      this.destination = {};
    }
    createGain() {
      return node();
    }
    createDynamicsCompressor() {
      const p = () => ({ value: 0 });
      return { threshold: p(), knee: p(), ratio: p(), attack: p(), release: p(), connect: (to) => to };
    }
    createOscillator() {
      notes.count++;
      return {
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect: (to) => to,
        start() {},
        stop() {},
      };
    }
    createBufferSource() {
      const s = {
        playing: false,
        connect: (to) => to,
        start() {
          s.playing = true;
        },
        stop() {
          s.playing = false;
        },
      };
      sources.push(s);
      return s;
    }
    async decodeAudioData(data) {
      return { song: data };
    }
  }
  const h = createGameHarness({
    AudioContext,
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => {
        store[k] = String(v);
      },
    },
    setTimeout: (fn, ms) => {
      if (ms === 190) timers.push(fn);
      return timers.length || 1;
    },
    fetch: async (url) => {
      fetched.push(url);
      return { ok, status: ok ? 200 : 404, arrayBuffer: async () => url };
    },
  });
  h.context.window.AudioContext = AudioContext;
  const settle = () => new Promise((r) => setImmediate(r));
  const tick = async (n = 1) => {
    for (let i = 0; i < n; i++) {
      for (const fn of timers.splice(0)) fn();
      await settle();
      await settle();
    }
  };
  const pick = (value) => h.game.ui.bgmSelect.handlers.change({ target: { value } });
  return {
    h,
    store,
    fetched,
    sources,
    notes,
    tick,
    pick,
    playing: () => sources.filter((s) => s.playing).map((s) => s.buffer.song),
  };
}

(async () => {
  let t = setup();
  assert.equal(t.h.game.ui.bgmSelect.value, "", "the built-in tune is the default");
  assert.deepEqual(t.fetched, [], "no song is downloaded until one is picked");

  t.h.game.S.running = true;
  t.pick("rush");
  await t.tick(3);
  assert.equal(t.store[KEY], "rush", "the choice is saved");
  assert.deepEqual(t.fetched, ["assets/bgm/rush.mp3"], "only the picked song is downloaded, once");
  assert.deepEqual(t.playing(), ["assets/bgm/rush.mp3"]);
  assert.ok(
    t.sources[0].loop && t.sources[0].loopStart === 3.04 && t.sources[0].loopEnd === 100.32,
    "repeats after its build-up",
  );
  assert.equal(t.notes.count, 0, "the built-in tune is silent under a song");

  t.pick("boss");
  await t.tick(3);
  assert.deepEqual(t.playing(), ["assets/bgm/boss.mp3"], "changing song stops the old one");
  t.h.context.document.hidden = true;
  await t.tick();
  assert.deepEqual(t.playing(), [], "silent in a hidden tab");
  t.h.context.document.hidden = false;
  await t.tick();
  assert.deepEqual(t.playing(), ["assets/bgm/boss.mp3"], "comes back with the tab");
  t.pick("");
  await t.tick(2);
  assert.deepEqual(t.playing(), []);
  assert.ok(t.notes.count > 0, "back to the built-in tune");
  t.pick("duo");
  await t.tick(3);
  t.h.game.S.running = false;
  await t.tick(2);
  assert.deepEqual(t.playing(), [], "stops when the run ends");

  t = setup({ [KEY]: "climb" });
  assert.equal(t.h.game.ui.bgmSelect.value, "climb", "the saved song is kept");
  t.h.game.S.running = false;
  t.pick("duo");
  await t.tick(3);
  assert.deepEqual(t.playing(), ["assets/bgm/duo.mp3"], "a pick on the start screen is previewed");
  t.h.advance(9000);
  await t.tick();
  assert.deepEqual(t.playing(), [], "the preview ends");

  t = setup({ [KEY]: "../x" });
  assert.equal(t.h.game.ui.bgmSelect.value, "", "an unknown saved song falls back to the built-in tune");
  t = setup({}, { ok: false });
  t.h.game.S.running = true;
  t.pick("rush");
  await t.tick(4);
  assert.ok(t.notes.count > 0 && !t.sources.length, "a failed download falls back to the built-in tune");
  assert.equal(t.fetched.length, 1, "and is not retried every beat");
  console.log(
    "PASS bgm select: default, saved choice, one download, switching, hidden tab, end of run, preview, fallback.",
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
