"use strict";

// Runs the game in a VM with a stub page. src/ is joined in memory by link-game.cjs; nothing is
// written back or included in the web build.
const strictAssert = require("node:assert/strict");
const vm = require("node:vm");
const { linkGame } = require("./link-game.cjs");

// What a test may reach, under the short names the tests use.
const TEST_API = {
  S: "state",
  ui: "ui",
  reset: "resetRun",
  damageEnemies: "damageEnemies",
  playerMove: "playerMove",
  moves: "refreshMoves",
  dirs: "moveOffsets",
  edgeMoveTargets: "edgeMoveTargets",
  fitBoard: "fitBoard",
  enemyBeat: "runEnemyTurn",
  beginPlayerTurn: "beginPlayerTurn",
  tick: "tick",
  spawn: "spawnEnemy",
  spawnBoss: "spawnBoss",
  chooseSafeCells: "chooseSafeCells",
  bossHits: "bossWouldHit",
  isWall: "isWall",
  openUpgrade: "openUpgrade",
  chooseUpgrade: "chooseUpgrade",
  gainXp: "gainXp",
  boss: "currentBoss",
  terrainAt: "terrainAt",
  wormholeExit: "wormholeExit",
  autoMove: "autoMove",
  rerollTraits: "rerollTraits",
  renderChoices: "renderChoices",
  hud: "renderHud",
  renderTraitCodex: "renderTraitCodex",
  spawnFieldItem: "spawnFieldItem",
  updateHiddenGrowth: "updateHiddenGrowth",
  advanceGrowthNotice: "advanceGrowthNotice",
  hiddenTraitFx: "addGrowthEffect",
  openDevPick: "openDevPick",
  resolveRisk: "resolveRisk",
  offerRisk: "offerRisk",
  draw: "drawScene",
  drawRewind: "drawRewind",
  rememberRewind: "rememberRewind",
  beginDeathRewind: "beginDeathRewind",
  inspectEnemy: "inspectEnemy",
  tap: "tapBoard",
  advanceDifficultyClock: "advanceDifficultyClock",
  projectedEnemyCapture: "wouldBeCaptured",
  startVerifiedRun: "startVerifiedRun",
  pos: "cellToScreen",
  size: "cellSize",
  updateEnemyTraitTip: "updateEnemyTraitTip",
  toward: "stepToward",
  loadLeaderboard: "loadLeaderboard",
  submitScore: "submitScore",
  openPieceSelect: "openPieceSelect",
  over: "showResult",
  leaderboardRank: "leaderboardRank",
  leaderboardCutoff: "leaderboardCutoff",
  offerScoreSubmission: "offerScoreSubmission",
  devBeat: "devBeat",
  edgeEnemyTargets: "edgeEnemyTargets",
  flashHeldTraits: "flashHeldTraits",
};

class Element {
  constructor() {
    this.children = [];
    this.style = {
      setProperty(name, value) {
        this[name] = value;
      },
      removeProperty(name) {
        delete this[name];
      },
    };
    this.dataset = {};
    this.value = "0";
    this.checked = false;
    this.disabled = false;
    this.handlers = {};
    const classes = new Set();
    this.classList = {
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
      toggle: (name, force) => (
        (force ?? !classes.has(name)) ? classes.add(name) : classes.delete(name),
        classes.has(name)
      ),
      contains: (name) => classes.has(name),
    };
  }
  append(...children) {
    this.children.push(...children);
  }
  appendChild(child) {
    this.append(child);
    return child;
  }
  replaceChildren(...children) {
    this.children = children;
  }
  get lastChild() {
    return this.children.at(-1);
  }
  set innerHTML(value) {
    this.html = value;
    this.children = [new Element(), new Element(), new Element()];
  }
  get innerHTML() {
    return this.html || "";
  }
  set textContent(value) {
    this.text = value;
    this.children = [];
  }
  get textContent() {
    return this.text || "";
  }
  addEventListener(event, handler) {
    this.handlers[event] = handler;
  }
  setAttribute(name, value) {
    (this.attributes ||= {})[name] = value;
  }
  querySelector(selector) {
    this.queries ||= new Map();
    if (!this.queries.has(selector)) this.queries.set(selector, new Element());
    return this.queries.get(selector);
  }
  querySelectorAll() {
    return [];
  }
  focus() {}
  select() {}
  remove() {
    this.removed = true;
  }
  animate(frames, options) {
    const animation = {
      frames,
      options,
      cancelled: false,
      cancel() {
        this.cancelled = true;
      },
    };
    (this.animations ||= []).push(animation);
    return animation;
  }
  getBoundingClientRect() {
    return { width: 1280, height: 720, left: 0, top: 0 };
  }
  // A no-op 2D context that remembers drawn text and measures it roughly
  // (font size × 0.6 per character), enough for layout code and assertions.
  getContext() {
    if (this.context) return this.context;
    const texts = [];
    const state = { font: "10px sans-serif", texts };
    this.context = new Proxy(state, {
      get: (target, key) => {
        if (key in target) return target[key];
        if (key === "measureText")
          return (text) => ({
            width: String(text).length * (parseFloat(/(\d+(?:\.\d+)?)px/.exec(target.font)?.[1]) || 10) * 0.6,
          });
        if (key === "fillText")
          return (text, x, y) => texts.push({ text: String(text), x, y, font: target.font, color: target.fillStyle });
        if (key === "createRadialGradient") return () => ({ addColorStop() {} });
        return () => {};
      },
      set: (target, key, value) => {
        target[key] = value;
        return true;
      },
    });
    return this.context;
  }
}

function seededRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  next.reset = (nextSeed) => {
    state = nextSeed >>> 0;
  };
  next.state = () => state;
  return next;
}

function createGameHarness(options = {}) {
  const elements = new Map();
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  const choiceSelectors = new Set([".upgrade-choice", ".upgrade-option", ".upgrade-info"]);
  const numbered = (selector, length, key) =>
    Array.from({ length }, (_, index) => {
      const item = element(selector + index);
      item.dataset[key] = String(index);
      return item;
    });
  const queryAll = (selector) => {
    if (options.withHeldUi && selector === ".held-trait-slot") return numbered(selector, 6, "slot");
    return options.withUpgradeUi && choiceSelectors.has(selector) ? numbered(selector, 3, "choice") : [];
  };
  let now = 1000;
  const random = seededRandom(options.seed ?? 20261016);
  const seededMath = Object.create(Math);
  seededMath.random = random;
  const context = {
    I18n: require("../i18n.js"),
    // An ablation passes its own rules; otherwise the linked game brings its own copy.
    ...(options.TraitSystem ? { TraitSystem: options.TraitSystem } : {}),
    console,
    Math: seededMath,
    performance: { now: () => now },
    document: {
      querySelector: element,
      querySelectorAll: queryAll,
      createElement: () => new Element(),
      documentElement: new Element(),
      handlers: {},
      addEventListener(type, handler) {
        (this.handlers[type] ||= []).push(handler);
      },
    },
    localStorage: options.localStorage || { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {} },
    window: options.coop ? { location: { search: "?coop=1" } } : {},
    devicePixelRatio: 1,
    screen: { width: 1280 },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    requestAnimationFrame() {},
    setTimeout: options.setTimeout || (() => 0),
    clearTimeout() {},
    ...(options.fetch ? { fetch: options.fetch } : {}),
    Image: class {},
  };
  vm.createContext(context);
  const modules = vm.runInContext(linkGame({ patch: options.patch }), context, { filename: "linked-game.js" });
  const exported = Object.assign({}, ...Object.values(modules));
  const game = Object.fromEntries(
    Object.entries(TEST_API).map(([name, target]) => {
      if (!exported[target]) throw new Error(`The harness hands out ${target}, but no module exports it`);
      return [name, exported[target]];
    }),
  );
  return {
    game,
    context,
    elements,
    random,
    now: () => now,
    advance(ms) {
      now += ms;
      return now;
    },
    reset({ running = true, phase = "player" } = {}) {
      game.reset();
      game.S.running = running;
      game.S.phase = phase;
      game.S.enemies = [];
      now += 1000;
      return game.S;
    },
  };
}

// Arrays and objects made inside the VM have another realm's prototypes, which deepEqual refuses even when
// the contents match. Copying both sides into this realm compares the contents only.
const assert = Object.assign((...args) => strictAssert(...args), strictAssert, {
  deepEqual: (actual, expected, message) =>
    strictAssert.deepEqual(structuredClone(actual), structuredClone(expected), message),
  notDeepEqual: (actual, expected, message) =>
    strictAssert.notDeepEqual(structuredClone(actual), structuredClone(expected), message),
});

module.exports = { assert, Element, seededRandom, createGameHarness };
