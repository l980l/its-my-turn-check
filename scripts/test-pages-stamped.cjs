"use strict";

// index.html and coop.html name every module and stylesheet with a hash of its content. After a change to src/, the
// styles or i18n.js, run: npm run stamp
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

async function main() {
  const { stampPage } = await import("./stamp-pages.mjs");
  for (const page of ["index.html", "coop.html"]) {
    const html = fs.readFileSync(path.join(__dirname, "..", page), "utf8");
    assert.ok((await stampPage(page, html)) === html, `${page} is out of date: run npm run stamp`);

    // The check itself: a changed file or a missing module is noticed.
    const [, hash] = html.match(/src\/main\.js\?v=(\w+)|coop-page\/main\.js\?v=(\w+)/).filter(Boolean);
    assert.ok((await stampPage(page, html.replaceAll(hash, "00000000"))) === html, "an old hash is replaced");
    const [link] = html.match(/ *<link rel="modulepreload"[^>]*>\n/);
    assert.ok((await stampPage(page, html.replace(link, ""))) === html, "a missing module is put back");
  }
  console.log("PASS pages: both pages name the current version of every file.");
}
main();
