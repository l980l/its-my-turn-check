"use strict";

// The solo game in English: no Korean reaches the screen (elements, labels or canvas) from the start
// screen to the result, every Korean element in index.html carries its English, and co-op cards are
// read in each player's own language.
process.env.GAME_LANG = "en";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createGameHarness } = require("./game-harness.cjs");
const TraitSystem = require("../src/rules/traits.js");
const EnemyTraits = require("../src/rules/enemy-traits.js");
const { HANGUL, koreanOutsideT } = require("./korean-outside-t.cjs");
const { SRC, sourceFiles } = require("./source-hash.cjs");

// index.html: each Korean text sits in an element with data-en (or inside one), each Korean attribute has a
// data-en- twin, and data-en never replaces a child the game looks up by id.
function checkHtml(html) {
  const VOID = new Set(["br", "input", "img", "meta", "link", "hr"]);
  const TWINS = {
    "aria-label": "data-en-label",
    title: "data-en-title",
    placeholder: "data-en-placeholder",
    alt: "data-en-alt",
  };
  const problems = [];
  const stack = [];
  let covered = 0;
  const source = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(style|script)\b[\s\S]*?<\/\1>/g, "");
  for (const [token, close, name, rest] of source.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|[^">])*)>|[^<]+/g)) {
    if (!name) {
      if (!HANGUL.test(token)) continue;
      if (stack.some((node) => "data-en" in node.attrs)) covered++;
      else if (!stack.some((node) => node.language)) problems.push(`no data-en: ${token.trim()}`);
      continue;
    }
    if (close) {
      let open;
      do open = stack.pop();
      while (open && open.name !== name);
      continue;
    }
    const attrs = Object.fromEntries([...rest.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? ""]));
    const holder = stack.find((node) => "data-en" in node.attrs);
    if (holder && attrs.id) problems.push(`data-en would remove #${attrs.id}`);
    const node = { name, attrs };
    // The language setting itself is shown in both languages.
    node.language = attrs.id === "langSelect" || stack.at(-1)?.language;
    for (const [key, value] of Object.entries(attrs)) {
      if (key.startsWith("data-en")) {
        if (!value.trim() || HANGUL.test(value)) problems.push(`${key} is not English: ${value}`);
      } else if (HANGUL.test(value) && !node.language) {
        if (attrs[TWINS[key]]) covered++;
        else problems.push(`no English for ${key}: ${value}`);
      }
    }
    if (!VOID.has(name) && !/\/\s*$/.test(rest)) stack.push(node);
  }
  return { problems, covered };
}
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const page = checkHtml(html.replace(/<span[^>]*>\s*언어 · Language\s*<\/span\s*>/, ""));
assert.deepEqual(page.problems, [], "every Korean element in index.html has its English");
assert.ok(page.covered > 80, `the check read the page: ${page.covered}`);
assert.equal(
  checkHtml(html.replace(' data-en="Reroll · 2 / 2"', "")).problems.length > page.problems.length,
  true,
  "a missing translation is noticed",
);

// src/: Korean only appears inside T(...), in records translated when shown, and in errors nobody sees.
// The co-op screens and the trait texts have their own tests: test-i18n-coop.cjs, test-i18n-traits.cjs.
const TESTED_ELSEWHERE = ["rules/trait-texts.js", "render/enemy-trait-icons.js"];
for (const file of sourceFiles().filter((name) => !name.startsWith("coop/") && !TESTED_ELSEWHERE.includes(name))) {
  for (const text of koreanOutsideT(fs.readFileSync(path.join(SRC, file), "utf8")))
    assert.fail(`${file} has Korean without T: ${text}`);
}
assert.deepEqual(
  koreanOutsideT('ui.x.textContent = "안녕"; T("좋아", "ok"); // 주석'),
  ["안녕"],
  "a missing translation is noticed",
);

// Everything the game wrote: text, markup, attributes and canvas text.
let screens = 0;
function written(h) {
  const seen = new Set();
  const out = [];
  const visit = (node) => {
    if (!node || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    out.push(
      node.text,
      node.html,
      node.title,
      node.placeholder,
      ...Object.values(node.attributes || {}),
      ...Object.values(node.dataset || {}),
    );
    (node.context?.texts || []).forEach((t) => out.push(t.text));
    (node.children || []).forEach((child) => (typeof child === "string" ? out.push(child) : visit(child)));
    node.queries?.forEach(visit);
  };
  h.elements.forEach(visit);
  return out.filter((text) => text !== undefined && text !== null).map(String);
}
function screen(h, name) {
  const korean = written(h).filter((text) => HANGUL.test(text));
  assert.deepEqual([...new Set(korean)], [], `${name} shows Korean`);
  screens++;
}
const settle = async () => {
  for (let i = 0; i < 4; i++) await new Promise((resolve) => setImmediate(resolve));
};

(async () => {
  let rankTotal = 2;
  let submitError = "";
  let offline = false;
  let rows = [];
  const h = createGameHarness({
    withUpgradeUi: true,
    withHeldUi: true,
    setTimeout: () => 0,
    fetch: async (url, options) => {
      if (offline) throw new TypeError("Failed to fetch");
      if (url.includes("/functions/")) {
        if (JSON.parse(options.body).action === "submit")
          return { ok: !submitError, json: async () => ({ error: submitError }) };
        return { ok: true, json: async () => ({ runId: "r", runToken: "t" }) };
      }
      return { ok: true, headers: { get: () => `0-0/${rankTotal}` }, text: async () => JSON.stringify(rows) };
    },
  });
  const { game } = h;
  const { ui, S } = game;
  const canvas = h.elements.get("#game");
  const pawn = (x, y, more = {}) => ({
    x,
    y,
    type: "pawn",
    face: { x: 0, y: 1 },
    hp: 1,
    maxHp: 1,
    enemyTraits: [],
    ...more,
  });
  const fresh = (values = {}, player = {}) => {
    h.reset({ phase: "player" });
    Object.assign(S, { grace: 0, wave: 7, items: [], terrain: [], emberHazards: [] }, values);
    Object.assign(S.player, { piece: "queen", rank: 1 }, player);
    game.moves();
    game.hud();
    return S;
  };
  const hintIs = (pattern, name) => {
    assert.match(ui.hint.textContent, pattern, name);
    screen(h, name);
  };
  Object.assign(ui.enemyTraitTip, { offsetWidth: 200, offsetHeight: 60 });
  const hover = ({ x, y }) => {
    canvas.handlers.pointermove({ pointerType: "mouse", clientX: x, clientY: y });
    game.updateEnemyTraitTip();
    h.advance(2000);
    game.updateEnemyTraitTip();
    assert.ok(!ui.enemyTraitTip.classList.contains("hidden"), "the tip is shown");
    screen(h, `tip: ${ui.enemyTraitTipName.textContent}`);
    return `${ui.enemyTraitTipName.textContent}\n${ui.enemyTraitTipCopy.textContent}`;
  };
  // The live HUD needs a frame to refresh the chips.
  const frame = () => {
    h.context.innerWidth = 1280;
    h.context.innerHeight = 720;
    game.tick(h.advance(16));
  };

  // Start: how to play, codex, ranking and the piece choice.
  h.context.innerHeight = 720;
  h.context.innerWidth = 1280;
  ui.tutorialButton.handlers.click();
  for (let i = 0; i < 8; i++) {
    assert.ok(ui.tutorialTitle.textContent && ui.tutorialVisual.innerHTML);
    screen(h, `how to play ${i + 1}`);
    if (i < 7) ui.tutorialNext.handlers.click();
  }
  assert.equal(ui.tutorialNext.textContent, "Close");
  ui.traitCodexButton.handlers.click();
  screen(h, "codex");
  game.openPieceSelect();
  screen(h, "piece choice");
  assert.match(ui.pieceSelectList.children[0].innerHTML, /Queen/);
  h.reset({ running: false });
  await game.loadLeaderboard(0);
  screen(h, "empty ranking");
  rows = [{ name: "A", piece: "rook", score: 1200, created_at: "2026-12-01T00:00:00Z" }];
  await game.loadLeaderboard(0);
  screen(h, "ranking");
  offline = true;
  await game.loadLeaderboard(0).catch(() => {});
  await settle();
  screen(h, "ranking offline");
  offline = false;

  // Moving, chips, hints and kills.
  fresh({ grace: 1 });
  game.beginPlayerTurn();
  hintIs(/for 1 more turn\./, "one safe turn");
  fresh({ grace: 3, invincibleBeats: 2, rangeBoostMoves: 1, extendedMoves: 2, riskBeats: 5 });
  frame();
  assert.match(ui.statusChips.innerHTML, /<b>3<\/b> turns.*<b>1<\/b> move</);
  screen(h, "chips");
  fresh();
  game.beginPlayerTurn();
  hintIs(/glowing tile/, "plain turn");
  fresh({ enemies: [pawn(9, 9)] });
  game.playerMove(S.moves[0]);
  hintIs(/enemies/, "move");
  fresh({ enemies: [pawn(0, -1), pawn(9, 9)] });
  game.playerMove(S.moves.find((m) => m.x === 0 && m.y === -1));
  hintIs(/Chain ×1! \+[\d,]+ pts/, "kill");
  fresh({ enemies: [pawn(0, -1, { hp: 3, maxHp: 3 })] });
  game.playerMove(S.moves.find((m) => m.x === 0 && m.y === -1));
  hintIs(/^Hit!/, "hit");
  fresh({ extendedMoves: 2, enemies: [pawn(9, 9)] });
  game.playerMove(S.moves[0]);
  hintIs(/1 left/, "necklace");
  for (const type of ["wall", "amplifier", "inhibitor", "wormhole"]) {
    fresh({ terrainNotice: type });
    game.beginPlayerTurn();
    hintIs(/^New terrain/, type);
  }
  fresh({ items: [{ type: "chest", x: 0, y: -1, life: 5 }] });
  game.playerMove(S.moves.find((m) => m.x === 0 && m.y === -1));
  game.draw();
  screen(h, "chest");
  fresh({
    terrain: [
      { x: 0, y: -1, type: "wormhole", pair: 1 },
      { x: 6, y: 6, type: "wormhole", pair: 1 },
    ],
  });
  game.playerMove(S.moves.find((m) => m.x === 0 && m.y === -1));
  screen(h, "wormhole");
  fresh({ riskBeats: 1 });
  game.beginPlayerTurn();
  hintIs(/1 turn left/, "contract turn");
  for (const accept of [true, false]) {
    fresh();
    game.offerRisk();
    screen(h, "contract offer");
    game.resolveRisk(accept);
    screen(h, "contract answer");
  }

  fresh({ wave: 7, enemies: [], emberHazards: [{ x: 0, y: 0, detonateWave: 8 }] });
  game.enemyBeat();
  hintIs(/ember/, "ember");
  game.over();
  assert.match(ui.result.textContent, /Ember blast$/);
  fresh({ enemies: [pawn(0, -1)] });
  game.enemyBeat();
  hintIs(/captured you/, "captured");
  fresh(
    { terrain: [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => ({ x, y, type: "wall" }))).filter((t) => t.x || t.y) },
    { piece: "king" },
  );
  game.beginPlayerTurn();
  hintIs(/^You have no moves/, "no moves");
  frame();
  screen(h, "no moves chip");

  // Level-up: every kind of reward.
  const level = (name, player, title) => {
    fresh({ enemies: [] }, player);
    game.openUpgrade(true, 1);
    assert.match(ui.upgradeTitle.textContent, title);
    game.tick(h.advance(16));
    screen(h, name);
    h.advance(900);
  };
  const six = TraitSystem.traits.slice(0, 6).map((t) => t.id);
  const levels = (n) => Object.fromEntries(six.map((id) => [id, n]));
  level("promotion", { rank: 0 }, /promoted/);
  game.chooseUpgrade(0);
  hintIs(/^Promoted to [A-Z]+! Move again\.$/, "promoted");
  for (const piece of ["knight", "bishop", "rook", "queen", "king"]) {
    fresh({ enemies: [] }, { rank: 0 });
    game.openUpgrade(true, 1);
    S.upgradeOptions = [piece];
    game.renderChoices();
    screen(h, `promotion to ${piece}`);
  }
  level("new trait", {}, /^Choose a trait$/);
  ui.choiceInfo[0].handlers.click({ stopPropagation() {}, preventDefault() {} });
  assert.match(ui.upgradeDetailCopy.textContent, /[a-z]/);
  screen(h, "trait details");
  game.rerollTraits();
  screen(h, "reroll");
  h.advance(900);
  game.chooseUpgrade(0);
  hintIs(/Reward/, "reward taken");
  level("trait upgrade", { traits: [...six], traitLevels: levels(1) }, /upgrade/);
  level("all maxed", { traits: [...six], traitLevels: levels(5) }, /maxed/);
  for (const player of [{}, { traits: [...six], traitLevels: levels(1) }, { traits: [...six], traitLevels: levels(5) }])
    level("fork", { rank: 4, ...player }, /Choose your reward/);
  game.chooseUpgrade(0);
  assert.equal(ui.upgradeTitle.textContent, "Your new piece");
  screen(h, "new piece");

  // Held traits: cooldown on its own line, synergy and mastery notices.
  for (const trait of TraitSystem.traits)
    for (const mastered of [false, true]) {
      fresh(
        {},
        {
          traits: [trait.id],
          traitLevels: { [trait.id]: 5 },
          mastered: { [trait.id]: mastered },
          traitXp: { [trait.id]: 1 },
        },
      );
      h.elements.get(".held-trait-slot0").handlers.click?.({ stopPropagation() {} });
      assert.ok(ui.heldCopy.textContent, trait.id);
      assert.doesNotMatch(ui.heldCopy.textContent, / · \d+-turn cooldown/);
      screen(h, `held ${trait.id}`);
    }
  for (const synergy of TraitSystem.SYNERGIES) {
    fresh({}, { traits: [...synergy.recipe], traitLevels: {} });
    S.growthNotices = [];
    S.growthNoticeActive = null;
    game.updateHiddenGrowth();
    assert.equal(ui.growthName.textContent, synergy.name);
    screen(h, `synergy ${synergy.id}`);
  }
  S.growthNoticeActive = null;
  S.growthNotices = [{ kind: "mastery", id: "shockwave", color: "#fff" }];
  game.advanceGrowthNotice();
  assert.equal(ui.growthName.textContent, "Supernova");
  screen(h, "mastery");

  // Tooltips: each piece, trait, item, terrain and an off-screen enemy.
  for (const type of ["pawn", "knight", "bishop", "rook", "queen", "king"]) {
    fresh({
      enemies: [
        pawn(2, 0, { type, enemyTraits: [...EnemyTraits.ids], splitsLeft: 2 }),
        pawn(3, 0, { enemyTraits: ["guardian"] }),
      ],
    });
    hover(game.pos(2, 0));
    game.draw();
    game.inspectEnemy(S.enemies[0]);
    screen(h, `inspect ${type}`);
  }
  // The trait badge itself, on an enemy a Guardian protects.
  fresh({
    enemies: [pawn(2, 0, { enemyTraits: ["split"], splitsLeft: 2 }), pawn(3, 0, { enemyTraits: ["guardian"] })],
  });
  {
    const q = game.pos(2, 0);
    const [badge] = require("../src/render/enemy-trait-icons.js").layout(q.x, q.y, game.size(), ["split"]);
    assert.match(hover(badge), /^Split · Enemy trait\n[^]*Splits left: 2\nA Guardian/);
  }
  S.enemies[0].enemyTraits = [];
  assert.match(hover(game.pos(2, 0)), /Guarded/);
  for (const type of ["aegis", "stride", "necklace", "judgement", "chest"]) {
    fresh({ items: [{ type, x: 0, y: 2, life: 1 }] });
    assert.match(hover(game.pos(0, 2)), /in 1 turn\./);
  }
  for (const type of ["wall", "amplifier", "inhibitor", "wormhole"]) {
    fresh({ terrain: [{ type, x: 0, y: 2, pair: 1 }] });
    assert.match(hover(game.pos(0, 2)), /· Terrain/);
  }
  fresh({ emberHazards: [{ x: 1, y: 2, detonateWave: 99 }] });
  hover(game.pos(1, 2));
  fresh({ showOffscreenIndicators: true, enemies: [pawn(60, 0)] });
  assert.match(hover(game.edgeEnemyTargets()[0]), /^Off-screen · Enemy Pawn\n.*60 tiles away/);

  // Bosses: plate, hint and tip in every phase, then their strikes.
  const phases = ["sealed", "telegraph", "sanctuary", "vulnerable", "recover"];
  for (const kind of ["rook", "bloodQueen", "bishop", "checkmateBishop", "queen"])
    for (const phase of phases)
      for (const enraged of [false, true]) {
        fresh({ enemies: [] });
        game.spawnBoss(kind);
        const boss = game.boss();
        Object.assign(boss, {
          x: 2,
          y: 2,
          bossPhase: phase,
          enraged,
          seals: phase === "sealed" ? 1 : 0,
          sealMax: 4,
          replaced: "IRON ROOK",
          bossAxis: phase === "sealed" ? "row" : boss.bossAxis,
        });
        game.beginPlayerTurn();
        game.draw();
        assert.ok(
          canvas.getContext().texts.some((t) => /Attack now|1 seal ·|SAFE|Recovering|red lines/.test(t.text)),
          "boss plate",
        );
        assert.match(hover(game.pos(2, 2)), new RegExp(boss.bossName));
      }
  for (const kind of ["rook", "checkmateBishop"]) {
    fresh({ enemies: [], wave: 30 });
    game.spawnBoss(kind);
    const boss = game.boss();
    if (kind === "rook") Object.assign(boss, { x: -2, y: 0, bossAxis: "row", rageAxis: null, dash: null });
    else boss.safeCells = [{ x: 9, y: 9 }];
    S.phase = "enemy";
    game.enemyBeat();
    assert.equal(S.phase, "captured", kind);
    assert.match(S.deathReason, HANGUL, "the record stays Korean");
    hintIs(/’s (warning line|judgement)/, `${kind} strike`);
    game.over();
    screen(h, `${kind} result`);
  }

  // Game over: replay, result, ranking answers and submission.
  fresh({ wave: 14, score: 1200, startPiece: "rook", enemies: [pawn(0, -1)] });
  game.rememberRewind("ENEMY TURN");
  game.enemyBeat();
  assert.equal(S.phase, "captured");
  game.rememberRewind(`CHECKMATE · ${S.deathReason}`);
  game.beginDeathRewind();
  game.drawRewind();
  assert.ok(
    canvas.getContext().texts.some((t) => t.text === "CHECKMATE · Captured by a pawn"),
    "the replay names the killer",
  );
  screen(h, "replay");
  game.over();
  assert.equal(ui.result.textContent, `1,200 pts × 1.5 · ${S.wave} turns · 0 kills · Captured by a pawn`);
  assert.equal(ui.resultScore.textContent, "1,800 pts");
  screen(h, "result loading");
  await settle();
  assert.equal(ui.resultRank.textContent, "Estimated rank #3");
  screen(h, "result rank");
  ui.scoreName.value = "";
  await game.submitScore();
  screen(h, "no name");
  ui.scoreName.value = "A";
  S.runTicket = { failed: true };
  await game.submitScore();
  screen(h, "unverified");
  for (const error of ["verified time limit", "expired", "not verified", "other", ""]) {
    submitError = error;
    S.runTicket = { runId: "r", runToken: "t" };
    await game.submitScore();
    screen(h, `submit ${error}`);
  }
  rankTotal = 20000;
  game.over();
  await settle();
  screen(h, "outside the ranking");
  S.score = 0;
  S.deathReason = "";
  S.wave = S.kills = 1;
  game.over();
  assert.equal(ui.result.textContent, "0 pts × 1.5 · 1 turn · 1 kill · Captured by an enemy");
  screen(h, "zero points");
  S.score = 10;
  offline = true;
  game.over();
  await settle();
  screen(h, "ranking down");

  // DEV tools.
  fresh({ dev: true, enemies: [] });
  for (const kind of ["piece", "trait", "boss", "master", "enemy"]) {
    game.openDevPick(kind);
    screen(h, `DEV ${kind}`);
    ui.devPickOptions.children[0].handlers.click?.();
    screen(h, `DEV picked ${kind}`);
    S.phase = "player";
  }

  // Co-op: the host plays in Korean, and the partner reads the same cards and notices in English.
  const load = (lang) => {
    delete require.cache[require.resolve("../i18n.js")];
    process.env.GAME_LANG = lang;
    const made = createGameHarness({ coop: true, withUpgradeUi: true, withHeldUi: true, seed: 9 });
    return { h: made, api: made.context.window.CoopGame, ui: made.game.ui, S: made.game.S };
  };
  const cards = (side) => [
    side.ui.upgradeTitle.textContent,
    ...side.S.upgradeOptions.flatMap((_, i) =>
      ["strong", "span", ".choice-effect"].map((s) => side.ui.choices[i].querySelector(s).textContent),
    ),
  ];
  const host = load("ko");
  const guest = load("en");
  const coopSix = TraitSystem.coopTraits.slice(0, 6).map((t) => t.id);
  const cases = {
    trait: (p) => p.forEach((q) => Object.assign(q, { rank: 1 })),
    upgrade: (p) =>
      p.forEach((q) =>
        Object.assign(q, {
          rank: 1,
          traits: [...coopSix],
          traitLevels: Object.fromEntries(coopSix.map((id) => [id, 2])),
        }),
      ),
    bonus: (p) =>
      p.forEach((q) =>
        Object.assign(q, {
          rank: 1,
          traits: [...coopSix],
          traitLevels: Object.fromEntries(coopSix.map((id) => [id, 5])),
        }),
      ),
    revive: (p) => {
      p.forEach((q) => Object.assign(q, { rank: 1 }));
      p[1].alive = false;
    },
    piece: () => {},
    fork: (p) => p.forEach((q) => Object.assign(q, { rank: 4 })),
  };
  for (const [name, arrange] of Object.entries(cases)) {
    host.api.start(["piece", "fork"].includes(name) ? undefined : ["queen", "rook"]);
    host.S.enemies = [];
    arrange(host.api.roster);
    host.api.debug("xp", null, 0);
    assert.equal(host.S.upgradeMode, name === "upgrade" ? "trait" : name);
    assert.ok(
      cards(host).some((text) => HANGUL.test(text)),
      `${name}: the host reads Korean`,
    );
    guest.api.view = 1;
    guest.api.apply(JSON.parse(JSON.stringify(host.api.snapshot())));
    const shown = cards(guest);
    assert.ok(shown[0] && shown[1], `${name}: the partner sees cards`);
    assert.deepEqual(
      shown.filter((text) => HANGUL.test(text)),
      [],
      `${name}: the partner reads English`,
    );
    screens++;
  }
  guest.api.start(["queen", "rook"]);
  guest.S.enemies = [];
  guest.api.roster.forEach((p) => (p.rank = 1));
  guest.api.roster[1].alive = false;
  guest.api.debug("xp", null, 0);
  guest.h.advance(900);
  guest.api.choose(0, 0, "upgrade");
  assert.equal(guest.ui.hint.textContent, "P2 is back.");
  guest.api.roster[1].alive = false;
  guest.api.debug("xp", null, 0);
  assert.match(guest.ui.hint.textContent, /^\d+ turns until P2 can be revived/);
  // And back: a Korean partner of an English host.
  guest.api.start(["queen", "rook"]);
  guest.S.enemies = [];
  guest.api.roster.forEach((p) => (p.rank = 1));
  guest.api.debug("xp", null, 0);
  host.api.view = 1;
  host.api.apply(JSON.parse(JSON.stringify(guest.api.snapshot())));
  assert.equal(host.ui.upgradeTitle.textContent, "특성을 선택하세요");
  assert.match(host.ui.choices[0].querySelector("strong").textContent, HANGUL);
  // Notices travel as ids too.
  const notice = { kind: "synergy", id: "warHorn", color: "#fff" };
  for (const [side, name] of [
    [host, "진군 나팔"],
    [guest, "War Horn"],
  ]) {
    side.S.growthNoticeActive = null;
    side.S.growthNotices = [notice];
    side.h.game.advanceGrowthNotice();
    assert.equal(side.ui.growthName.textContent, name);
  }

  console.log(
    `PASS English game: ${page.covered} index.html texts, ${screens} screens without Korean, co-op cards in each player's language.`,
  );
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
