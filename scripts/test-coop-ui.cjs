"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { readFolder } = require("./source-hash.cjs");
const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const html = read("coop.html");
const css = read("coop.css");
const script = readFolder("coop-page");
const solo = read("index.html");
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
assert.equal(new Set(ids).size, ids.length, "co-op IDs must remain unique");
for (const [, id] of script.matchAll(/\$\("#([^"]+)"\)/g))
  assert.ok(ids.includes(id), `existing co-op control #${id} is preserved`);
assert.match(
  html,
  /id="coopFrame1"\s+src="about:blank"/,
  "the local test's second board costs an online player nothing",
);
const fonts = read("fonts.css");
const art = "assets/its-my-turn-check-desktop-art.webp";
assert.ok(
  fs.existsSync(path.join(root, art)) && css.includes(art) && read("styles/menu.css").includes(art),
  "co-op and solo share the same key art",
);
for (const [, file] of fonts.matchAll(/url\("([^"]+)"\)/g))
  assert.ok(fs.existsSync(path.join(root, file)), `${file} exists`);
for (const page of [html, solo]) {
  assert.ok(page.includes('href="fonts.css?v='), "both pages use the same fonts");
  for (const asset of ["assets/fonts/bungee.woff2", "assets/fonts/gowun-game.woff2", art])
    assert.ok(page.includes(`href="${asset}"`), "critical assets are preloaded");
  assert.ok(!page.includes(".ttf"), "the 8 MB source font is never downloaded");
}
assert.ok(/font-family:\s*"Gowun Batang"/.test(css));
assert.ok(css.includes('"Bungee", sans-serif'));
assert.ok(!css.includes("Impact"), "legacy co-op title font is removed");
assert.ok(html.includes('for="roomInput"') && html.includes('aria-live="polite"'));
assert.ok(css.includes('data-screen="gameScreen"'), "key art does not obscure the game board");
assert.ok(/dataset\.screen\s*=\s*which\.id/.test(script));
const lobby = html.match(/<section id="lobby"[\s\S]*?<\/section>/)[0];
assert.ok(
  !lobby.includes("roomInput") && !lobby.includes('class="intro"'),
  "lobby does not expose code fields or explanatory paragraphs",
);
assert.ok(lobby.includes('id="openJoinButton"') && lobby.includes('id="howToPlayButton"'));
assert.ok(html.includes('<dialog id="joinDialog"') && html.includes('<dialog id="helpDialog"'));
assert.ok(
  /<form id="joinForm"[\s\S]*?id="roomInput"[\s\S]*?id="joinButton"[\s\S]*?<\/form>/.test(html),
  "code and submit action live in a real form",
);
assert.ok(html.includes('placeholder="ABC234"'), "example code follows the accepted alphabet");
assert.ok(script.includes('$("#joinForm").addEventListener("submit"') && script.includes("event.preventDefault()"));
assert.ok(!script.includes("__coopUi"), "browser fixture hooks never ship");
console.log("co-op UI contract tests passed: shared art/fonts, preserved controls, screen styles and input labels");
