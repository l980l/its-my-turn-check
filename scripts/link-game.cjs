"use strict";

// Joins src/ into one classic script, so a test can run a fresh game in its own VM context as often as
// it likes (an ES module exists once per process). Only tests and simulations use it; the page loads
// the modules themselves.
//
// Every module becomes a function that returns its exports, so names stay private to it. This needs two
// of the project's rules (docs/ARCHITECTURE.md, checked by test-architecture.cjs): modules do not import
// each other in a circle, and an exported name is never assigned again.
const fs = require("node:fs");
const path = require("node:path");

const SRC = path.join(__dirname, "..", "src");
const IMPORT = /^import (?:(?:\* as (\w+)|\{([^}]*)\}) from )?"([^"]+)";\n/gm;
const EXPORT_LIST = /^export \{([^}]*)\};\n?/gm;
const EXPORT_WORD = /^export (?=(?:async )?(?:const|function)\b)/gm;
const EXPORTED = /^export (?:async )?(?:const|function) ([\w$]+)/gm;

const splitNames = (list) =>
  list
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
// `a as b` reads "a: b" when it takes a module's exports apart, and "b: a" when it returns them.
const importName = (name) => name.replace(" as ", ": ");
const exportName = (name) => name.replace(/^(\w+) as (\w+)$/, "$2: $1");

// `patch(source, file)` may change a module before it is joined; `file` is its path inside src/.
// The script's value is `result`, an expression that finds the exports in `modules["rules/turns.js"]`.
function linkGame({ entry = "main.js", patch = (source) => source, result = "modules" } = {}) {
  const linked = new Map();
  const open = new Set();
  const add = (file) => {
    if (linked.has(file)) return;
    if (open.has(file)) throw new Error(`Circular import through ${file}`);
    open.add(file);
    const source = patch(fs.readFileSync(path.join(SRC, file), "utf8"), file);
    const imports = [];
    for (const [, namespace, names, target] of source.matchAll(IMPORT)) {
      const dependency = path.join(path.dirname(file), target);
      if (dependency.startsWith("..")) continue; // i18n.js: the context provides it
      add(dependency);
      const from = `modules[${JSON.stringify(dependency)}];\n`;
      // A test may put its own TraitSystem in the context instead.
      if (namespace) imports.push(`const ${namespace} = globalThis.${namespace} || ${from}`);
      else if (names) imports.push(`const { ${splitNames(names).map(importName).join(", ")} } = ${from}`);
    }
    const names = [...source.matchAll(EXPORTED)]
      .map((match) => match[1])
      .concat([...source.matchAll(EXPORT_LIST)].flatMap((match) => splitNames(match[1]).map(exportName)));
    const body = source.replace(IMPORT, "").replace(EXPORT_LIST, "").replace(EXPORT_WORD, "");
    linked.set(
      file,
      `modules[${JSON.stringify(file)}] = (() => {\n${imports.join("")}${body}return { ${names.join(", ")} };\n})();\n`,
    );
  };
  add(entry);
  return `(() => {\n"use strict";\nconst modules = {};\n${[...linked.values()].join("\n")}return ${result};\n})();\n`;
}

module.exports = { linkGame, SRC };
