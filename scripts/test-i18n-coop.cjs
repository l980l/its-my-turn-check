"use strict";

// The two-player mode in English: every Korean text has its English, and since the two players may use
// different languages, what one device sends carries Korean records and ids, never its own English.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const HANGUL = /[가-힣]/;

// 1. coop.html: Korean content needs data-en on itself or around it, Korean attributes need data-en-*.
{
  const VOID = new Set(["meta", "link", "input", "br", "img", "hr"]), stack = [];
  const html = read("coop.html").replace(/<!--[\s\S]*?-->/g, "").replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, "$1</script>");
  let checked = 0;
  for (const [, closing, tag, attributes, text] of html.matchAll(/<(\/?)([a-z][\w-]*)((?:[^>"]|"[^"]*")*)>([^<]*)/gi)) {
    if (closing) { while (stack.length && stack.pop().tag !== tag); }
    else {
      const attrs = Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
      const name = "<" + tag + (attrs.id ? "#" + attrs.id : "") + ">";
      for (const [from, to] of [["aria-label", "data-en-label"], ["title", "data-en-title"], ["placeholder", "data-en-placeholder"], ["alt", "data-en-alt"]])
        if (HANGUL.test(attrs[from] || "")) { assert.ok(attrs[to], `${name} ${from}="${attrs[from]}" has ${to}`); checked++; }
      for (const [key, value] of Object.entries(attrs)) if (key.startsWith("data-en")) assert.ok(value && !HANGUL.test(value), `${name} ${key} is English`);
      const outer = stack.find((node) => node.en);
      // apply() replaces the whole content, which would drop a control inside.
      if (outer) assert.ok(!attrs.id, `${name} is inside ${outer.name}, whose data-en would remove it`);
      const node = { tag, name, en: "data-en" in attrs };
      if (!VOID.has(tag) && !attributes.endsWith("/")) stack.push(node);
    }
    if (HANGUL.test(text)) { assert.ok(stack.some((node) => node.en), `"${text.trim()}" in ${stack.at(-1)?.name} has data-en`); checked++; }
  }
  assert.ok(checked > 60, "the page was really read: " + checked);
}

// Loads the game's modules again in one language. The harness requires some of them only when it makes
// a device, so each language's modules go back into the cache first.
const MODULES = ["i18n.js", "traits.js", "enemy-traits.js", "coop-runtime.js", "coop-session.js", "scripts/game-harness.cjs"].map((file) => path.join(root, file));
function load(lang) {
  const before = process.env.GAME_LANG;
  process.env.GAME_LANG = lang;
  for (const file of MODULES) delete require.cache[file];
  const [I18n, , , , Session, { createGameHarness }] = MODULES.map((file) => require(file));
  if (before === undefined) delete process.env.GAME_LANG; else process.env.GAME_LANG = before;
  const cached = MODULES.map((file) => require.cache[file]);
  return { I18n, Session, device(seed = 7) {
    MODULES.forEach((file, i) => { require.cache[file] = cached[i]; });
    const h = createGameHarness({ coop: true, withUpgradeUi: true, withHeldUi: true, seed });
    assert.equal(h.context.I18n.lang, lang);
    return { h, S: h.game.S, ui: h.game.ui, api: h.context.window.CoopGame };
  } };
}
const ko = load("ko"), en = load("en");
assert.equal(ko.I18n.en, false); assert.equal(en.I18n.en, true);

// 2. Scripts: Korean outside T() is only allowed in records, and every record has its English.
{
  const RECORD = /rankText=|deathReason\|\||remember\(|kill\(i,|new Error\(/;
  for (const file of ["coop.js", "coop-session.js", "coop-runtime.js"]) {
    let source = read(file).replace(/(^|\s)\/\/.*$/gm, "$1");
    for (let at; (at = source.search(/\bT\(/)) >= 0;) {
      let depth = 0, end = at + 1, quote = "";
      for (; end < source.length; end++) {
        const c = source[end];
        if (quote) { if (c === "\\") end++; else if (c === quote) quote = ""; }
        else if (c === '"' || c === "'" || c === "`") quote = c;
        else if (c === "(") depth++;
        else if (c === ")" && !--depth) break;
      }
      const call = source.slice(at, end + 1), pair = /^T\("([^"]*)","([^"]*)"\)$/.exec(call);
      if (pair) assert.ok(!HANGUL.test(pair[2]), `${file}: ${call} is English on the right`);
      source = source.slice(0, at) + "_" + source.slice(end + 1);
    }
    for (const line of source.split("\n")) if (HANGUL.test(line)) assert.match(line, RECORD, `${file}: Korean outside T()`);
  }
  const records = ["P1의 이름을 기다리는 중…", "등록하지 못했어요. 랭킹 서버 오류", "적에게 잡혔습니다.", "적에게 잡혔습니다", "P1 이동", "적 이동", "시작", "이어받음", "잔불 폭발"];
  for (const [, text] of read("coop.js").matchAll(/rankText="([^"]*[.…])"/g)) records.push(text);
  assert.ok(records.length >= 12, "the ranking texts were found");
  for (const record of records) {
    assert.equal(ko.I18n.record(record), record);
    assert.ok(!HANGUL.test(en.I18n.record(record)), `"${record}" is shown in English, not "${en.I18n.record(record)}"`);
  }
  const script = read("coop.js");
  for (const shown of ["deathText(p)", "deathText(players[view])", "I18n.record(record.reason)", "I18n.record(frame.label)", "I18n.record(snapshot.rankText"])
    assert.ok(script.includes(shown), "shown through I18n.record: " + shown);
}

// 3. The same run on a Korean and an English host sends exactly the same data.
function play({ Session, device }) {
  const { h, S, api } = device(), sent = [];
  let session;
  session = Session.create(api, () => sent.push(JSON.stringify([api.snapshot(), session?.flow()])), () => h.now());
  session.start();
  const traits = api.catalog.map((trait) => trait.id);
  for (let step = 0; step < 260 && session.flow().phase !== "over"; step++) {
    const flow = session.flow();
    if (flow.phase === "planning" && step % 12 === 0) session.debug(["trait", "master", "xp"][(step / 12) % 3], traits[Math.floor(step / 36) % 5], 0);
    if (flow.phase === "planning") { const move = api.auto(flow.current); if (move) session.move(flow.current, move, flow.roundId); }
    else if (flow.phase === "risk") for (const slot of [...flow.voters]) session.choose(slot, true, "risk");
    else if (flow.phase === "upgrade") for (const index of [step % 3, 0, 1, 2]) if (session.choose(flow.actor, index, "upgrade")) break;
    h.advance(600); session.update(flow.deadline + 1e6);
  }
  // Both fall: one to a pawn, one to embers.
  api.roster.forEach((p, i) => { p.alive = true; delete p.deathReason; p.x = i * 6; p.y = 0; });
  api.turns.forEach((turn) => { turn.grace = turn.invincibleBeats = 0; });
  Object.assign(S, { phase: "player", items: [], terrain: [], enemies: [{ x: 0, y: 1, type: "pawn", hp: 1, maxHp: 1, face: { x: 0, y: -1 }, enemyTraits: [] }], emberHazards: [{ x: 6, y: 0, detonateWave: S.wave + 1 }] });
  api.roster.forEach((p) => { p.traits = []; });
  api.enemyTurn();
  return { sent, reasons: api.players().map((p) => p.deathReason), last: api.snapshot(), replays: JSON.stringify(session.replays()) };
}
const fromKorean = play(ko), fromEnglish = play(en);
assert.ok(fromKorean.sent.length > 200, "the run was long enough: " + fromKorean.sent.length);
assert.ok(fromKorean.sent.some((data) => data.includes('"growthNoticeActive":{"kind"')), "the run showed a synergy or mastery");
assert.deepEqual(fromEnglish.sent, fromKorean.sent, "a host's language does not change what it sends");
assert.equal(fromEnglish.replays, fromKorean.replays, "nor the replays it sends");
assert.deepEqual(fromEnglish.reasons, ["폰에게 잡힘", "잔불 폭발"], "an English host records deaths in Korean");
assert.deepEqual(fromEnglish.reasons.map(en.I18n.record), ["Captured by a pawn", "Ember blast"], "which an English player reads in English");
for (const [type, korean, english] of [["knight", "나이트", "a knight"], ["bishop", "비숍", "a bishop"], ["rook", "룩", "a rook"], ["queen", "퀸", "a queen"], ["king", "킹", "a king"]]) {
  const { api, S } = en.device();
  api.start(["queen", "rook"]);
  const player = api.roster[0];
  api.roster[1].x = 40;
  // Each piece attacks from its own distance, so it starts from every near tile until it captures.
  for (const [x, y] of [[0, 1], [1, 1], [1, 2], [2, 1]]) if (player.alive) {
    player.x = player.y = 0; api.turns.forEach((turn) => { turn.grace = turn.invincibleBeats = 0; });
    Object.assign(S, { grace: 0, invincibleBeats: 0, items: [], terrain: [], enemies: [{ x, y, type, hp: 1, maxHp: 1, face: { x: 0, y: -1 }, enemyTraits: [] }] });
    api.enemyTurn();
  }
  assert.equal(player.deathReason, korean + "에게 잡힘", "an English host records the " + type + " in Korean");
  assert.equal(en.I18n.record(player.deathReason), "Captured by " + english);
}
for (const data of fromEnglish.sent) {
  const [{ world }] = JSON.parse(data);
  for (const item of [...world.upgradeOptions, ...(world.upgradeHeld?.options || []), ...world.growthNotices, world.growthNoticeActive])
    if (item && typeof item === "object") for (const key of ["name", "desc", "brief", "masterName"]) assert.ok(!(key in item), "no reward text is sent: " + key);
}

// 4. A reward reaches the other device as ids and is written there in that device's language.
// setup brings the host to each kind of reward; Korean must match what the host's own game wrote.
const REWARDS = {
  "first promotion": ({ api }) => { api.start(); api.debug("xp", null, 0); },
  trait: ({ api }) => api.debug("xp", null, 0),
  "trait upgrade": ({ api }) => { for (const id of api.catalog.slice(0, 6).map((trait) => trait.id)) api.debug("trait", id, 0); api.debug("xp", null, 0); },
  bonus: ({ api }) => { for (const id of api.catalog.slice(0, 6).map((trait) => trait.id)) for (let n = 0; n < 5; n++) api.debug("trait", id, 0); api.debug("xp", null, 0); },
  fork: ({ api }) => { api.start(); for (const p of api.roster) { p.rank = 4; p.piece = "rook"; } api.debug("xp", null, 0); },
  "revive P2": ({ api }) => { api.roster[1].alive = false; api.roster[0].rank = 1; api.debug("xp", null, 0); },
  "revive P1": ({ api }) => { api.roster[0].alive = false; api.roster[1].rank = 1; api.debug("xp", null, 1); },
};
// As plain data: the two devices are separate vm contexts, whose arrays never compare equal.
const text = ({ S, ui }) => JSON.parse(JSON.stringify({ mode: S.upgradeMode, title: ui.upgradeTitle.textContent, options: S.upgradeOptions.map((o) => typeof o === "string" ? o : [o.name, o.desc, o.icon]), held: S.upgradeHeld && [S.upgradeHeld.title, S.upgradeHeld.options.map((o) => o.name)] }));
for (const [name, setup] of Object.entries(REWARDS)) {
  const hosts = [ko, en].map(({ device }) => { const host = device(); host.api.start(["queen", "rook"]); setup(host); assert.equal(host.S.phase, "upgrade", name); return host; });
  const [wire, english] = hosts.map(({ api }) => JSON.parse(JSON.stringify(api.snapshot())));
  assert.deepEqual(english, wire, name + ": both hosts send the same");
  const reader = ko.device(), other = en.device();
  reader.api.apply(english); other.api.apply(wire);
  assert.deepEqual(text(reader), text(hosts[0]), name + ": the Korean reader sees what a Korean host sees");
  const shown = text(other);
  assert.ok(!HANGUL.test(shown.title), `${name}: "${shown.title}" is English`);
  if (shown.held) assert.ok(!HANGUL.test(shown.held[0]), `${name}: "${shown.held[0]}" is English`);
  // Trait names come from traits.js in the reader's language.
  if (shown.mode === "trait") other.S.upgradeOptions.forEach((option) => assert.equal(option.name, other.h.context.TraitSystem.atLevel(option.id, option.level).name));
  else assert.ok(!HANGUL.test(JSON.stringify(shown.options)), `${name}: ${JSON.stringify(shown.options)} is English`);
}

// 5. The game frame's own two-player lines.
{
  const { api, ui } = en.device();
  api.start(["queen", "rook"]); api.debug("xp", null, 0);
  api.present({ view: 1 });
  assert.equal(ui.coopRewardNote.textContent, "P1 is choosing · Tap a card to suggest it");
  api.recommend(1, 0);
  assert.equal(ui.choices[0].dataset.recommend, "You suggest");
  api.present({ view: 0 });
  assert.equal(ui.choices[0].dataset.recommend, "P2 suggests");
}
console.log("PASS co-op i18n: page, scripts, same data from either host, records and rewards in the reader's language.");
