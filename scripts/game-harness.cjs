"use strict";

// VM-only game harness. The hook injection happens in memory and is never
// written back to game.js or included in the web build.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class Element {
  constructor() {
    this.children = [];
    this.style = { setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } };
    this.dataset = {};
    this.value = "0";
    this.checked = false;
    this.disabled = false;
    this.handlers = {};
    const classes = new Set();
    this.classList = {
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
      toggle: (name, force) => ((force ?? !classes.has(name)) ? classes.add(name) : classes.delete(name), classes.has(name)),
      contains: (name) => classes.has(name),
    };
  }
  append(...children) { this.children.push(...children); }
  appendChild(child) { this.append(child); return child; }
  replaceChildren(...children) { this.children = children; }
  get lastChild() { return this.children.at(-1); }
  set innerHTML(value) { this.html = value; this.children = [new Element(), new Element(), new Element()]; }
  get innerHTML() { return this.html || ""; }
  set textContent(value) { this.text = value; this.children = []; }
  get textContent() { return this.text || ""; }
  addEventListener(event, handler) { this.handlers[event] = handler; }
  setAttribute(name, value) { (this.attributes ||= {})[name] = value; }
  querySelector(selector) {
    this.queries ||= new Map();
    if (!this.queries.has(selector)) this.queries.set(selector, new Element());
    return this.queries.get(selector);
  }
  querySelectorAll() { return []; }
  focus() {}
  select() {}
  remove() { this.removed = true; }
  animate(frames, options) {
    const animation = { frames, options, cancelled: false, cancel() { this.cancelled = true; } };
    (this.animations ||= []).push(animation);
    return animation;
  }
  getBoundingClientRect() { return { width: 1280, height: 720, left: 0, top: 0 }; }
  // A no-op 2D context that remembers drawn text and measures it roughly
  // (font size × 0.6 per character), enough for layout code and assertions.
  getContext() {
    if (this.context) return this.context;
    const texts = [];
    const state = { font: "10px sans-serif", texts };
    this.context = new Proxy(state, {
      get: (target, key) => {
        if (key in target) return target[key];
        if (key === "measureText") return (text) => ({ width: String(text).length * (parseFloat(/(\d+(?:\.\d+)?)px/.exec(target.font)?.[1]) || 10) * 0.6 });
        if (key === "fillText") return (text, x, y) => texts.push({ text: String(text), x, y, font: target.font, color: target.fillStyle });
        if (key === "createRadialGradient") return () => ({ addColorStop() {} });
        return () => {};
      },
      set: (target, key, value) => { target[key] = value; return true; },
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
  next.reset = (nextSeed) => { state = nextSeed >>> 0; };
  next.state = () => state;
  return next;
}

function createGameHarness(options = {}) {
  const gamePath = path.resolve(options.gamePath || path.join(__dirname, "..", "game.js"));
  const traitPath = path.resolve(options.traitPath || path.join(__dirname, "..", "traits.js"));
  const TraitSystem = options.TraitSystem || require(traitPath);
  const elements = new Map();
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  const choiceSelectors = new Set([".upgrade-choice", ".upgrade-option", ".upgrade-info"]);
  const queryAll = (selector) => options.withHeldUi && selector === ".held-trait-slot"
    ? Array.from({length:6}, (_, index) => {
      const item = element(selector + index);
      item.dataset.slot = String(index);
      return item;
    }) : options.withUpgradeUi && choiceSelectors.has(selector)
    ? Array.from({length:3}, (_, index) => {
      const item = element(selector + index);
      item.dataset.choice = String(index);
      return item;
    }) : [];
  let now = 1000;
  const random = seededRandom(options.seed ?? 20261016);
  const seededMath = Object.create(Math);
  seededMath.random = random;
  const context = {
    I18n: require("../i18n.js"),
    TraitSystem,
    EnemyTraits: require("../enemy-traits.js"),
    EnemyTraitIcons: require("../enemy-trait-icons.js"),
    PieceArt: require("../piece-art.js"),
    console,
    Math: seededMath,
    performance: { now: () => now },
    document: {
      querySelector: element,
      querySelectorAll: queryAll,
      createElement: () => new Element(),
      documentElement: new Element(),
      handlers: {},
      addEventListener(type, handler) { (this.handlers[type] ||= []).push(handler); },
    },
    localStorage: options.localStorage || { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {} },
    window: options.coop ? {CoopRuntime:require("../coop-runtime.js"),location:{search:"?coop=1"}} : {},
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
  let source = fs.readFileSync(gamePath, "utf8");
  const boot = "  reset();\n  requestAnimationFrame(tick);";
  const hook = [
    "  reset();",
    "  globalThis.__gameHarness = { S, ui, reset, damageEnemies, playerMove, moves, dirs, edgeMoveTargets, fitBoard, enemyBeat, beginPlayerTurn, tick, spawn, spawnBoss, chooseSafeCells, bossHits, isWall, openUpgrade, chooseUpgrade, gainXp, boss, terrainAt, wormholeExit, autoMove, rerollTraits, renderChoices, hud, renderTraitCodex, spawnFieldItem, updateHiddenGrowth, advanceGrowthNotice, hiddenTraitFx, openDevPick, resolveRisk, offerRisk, draw, drawRewind, rememberRewind, beginDeathRewind, inspectEnemy, tap, advanceDifficultyClock, projectedEnemyCapture, startVerifiedRun, pos, size, updateEnemyTraitTip, toward, ui, loadLeaderboard, submitScore, openPieceSelect, over, leaderboardRank, leaderboardCutoff, offerScoreSubmission, devBeat, edgeEnemyTargets, flashHeldTraits };",
    "  requestAnimationFrame(tick);",
  ].join("\n");
  if (!source.includes(boot)) throw new Error(`game bootstrap marker changed in ${gamePath}`);
  source = source.replace(boot, hook);
  vm.runInContext(source, context, { filename: gamePath });
  const game = context.__gameHarness;
  if (!game) throw new Error("game harness hook was not installed");
  return {
    game,
    context,
    elements,
    random,
    now: () => now,
    advance(ms) { now += ms; return now; },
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

module.exports = { Element, seededRandom, createGameHarness };
