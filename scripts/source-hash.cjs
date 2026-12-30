"use strict";

// One hash for everything under src/, so a measurement can say which build it measured.
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const SRC = path.join(__dirname, "..", "src");
const sourceFiles = () =>
  fs
    .readdirSync(SRC, { recursive: true })
    .filter((file) => file.endsWith(".js"))
    .sort();

function sourceHash() {
  const hash = crypto.createHash("sha256");
  for (const file of sourceFiles()) hash.update(`${file}\0`).update(fs.readFileSync(path.join(SRC, file)));
  return hash.digest("hex");
}

// Every module of one folder as one text, for tests that look for a phrase or an id.
const readFolder = (folder) =>
  sourceFiles()
    .filter((file) => path.dirname(file) === folder)
    .map((file) => fs.readFileSync(path.join(SRC, file), "utf8"))
    .join("\n");

module.exports = { SRC, sourceFiles, sourceHash, readFolder };
