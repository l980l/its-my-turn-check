"use strict";

// The structure rules of docs/ARCHITECTURE.md, checked on the import lines and the syntax tree of src/.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const acorn = require("acorn");
const { SRC, sourceFiles } = require("./source-hash.cjs");

// A folder may use itself and the folders listed here. main.js wires everything and may use all of them.
const MAY_USE = {
  core: [],
  net: ["core"],
  audio: ["core"],
  rules: ["core"],
  render: ["core", "rules"],
  ui: ["core", "rules", "render", "audio", "net"],
  input: ["core", "rules", "render", "ui"],
  dev: ["core", "rules", "ui"],
  coop: ["core", "rules", "render", "audio", "ui", "dev"],
  app: ["core", "rules", "render", "ui"],
  "coop-page": ["core", "net", "render"],
};
const MAX_LINES = 450;
// Data more than code: one entry per trait, which is easier to read in one place.
const LONG_FILES = ["rules/traits.js"];

const namesOf = (pattern) =>
  pattern.type === "ObjectPattern" ? pattern.properties.flatMap((p) => namesOf(p.value)) : [pattern.name];

function readModule(source, file) {
  const imports = [];
  const exports = new Map(); // name -> is it ever assigned again
  const { body } = acorn.parse(source, { ecmaVersion: "latest", sourceType: "module", locations: true });
  for (const node of body) {
    if (node.type === "ImportDeclaration") {
      const target = path.posix.join(path.posix.dirname(file), node.source.value);
      const names = node.specifiers.filter((s) => s.type === "ImportSpecifier").map((s) => s.imported.name);
      imports.push({ source: node.source.value, target, names });
    } else if (node.type === "ExportNamedDeclaration") {
      const { declaration } = node;
      if (declaration?.type === "VariableDeclaration")
        for (const { id } of declaration.declarations)
          for (const name of namesOf(id)) exports.set(name, declaration.kind !== "const");
      else if (declaration) exports.set(declaration.id.name, false);
      for (const { exported } of node.specifiers) exports.set(exported.name, false);
    }
  }
  return { imports, exports, lines: source.split("\n").length, crowded: crowdedLines(source, body) };
}

const isFunction = (node) => (node.declaration || node).type === "FunctionDeclaration";
// Functions, and the imports, that no blank line sets apart from what comes before.
function crowdedLines(source, body) {
  const lines = source.split("\n");
  return body.flatMap((node, i) => {
    const before = body[i - 1];
    const afterImports = before?.type === "ImportDeclaration" && node.type !== "ImportDeclaration";
    if (!before || !(isFunction(node) || isFunction(before) || afterImports)) return [];
    const between = lines.slice(before.loc.end.line, node.loc.start.line - 1);
    return between.some((line) => !line.trim()) ? [] : [node.loc.start.line];
  });
}

function findCircle(modules) {
  const done = new Set();
  const visit = (file, trail) => {
    if (trail.includes(file)) return [...trail.slice(trail.indexOf(file)), file];
    if (done.has(file) || !modules.has(file)) return null;
    for (const { target } of modules.get(file).imports) {
      const circle = visit(target, [...trail, file]);
      if (circle) return circle;
    }
    done.add(file);
    return null;
  };
  for (const file of modules.keys()) {
    const circle = visit(file, []);
    if (circle) return circle;
  }
  return null;
}

function problemsOf(sources) {
  const modules = new Map(Object.entries(sources).map(([file, source]) => [file, readModule(source, file)]));
  const problems = [];
  for (const [file, { imports, exports, lines, crowded }] of modules) {
    const folder = file.includes("/") ? file.split("/")[0] : null;
    if (folder && !MAY_USE[folder]) problems.push(`${file}: the folder ${folder} has no rule`);
    if (lines > MAX_LINES && !LONG_FILES.includes(file)) problems.push(`${file}: ${lines} lines`);
    for (const line of crowded) problems.push(`${file}:${line} needs a blank line before it`);
    const order = imports.map((entry) => entry.source);
    if (order.join() !== [...order].sort().join())
      problems.push(`${file}: imports are not in the order of their paths`);
    for (const [name, changes] of exports) if (changes) problems.push(`${file}: exports the variable ${name}`);
    for (const { target, names } of imports) {
      if (target === "../i18n.js" && file === "core/text.js") continue;
      if (!modules.has(target)) {
        problems.push(`${file}: imports ${target}, which does not exist`);
        continue;
      }
      const other = target.split("/")[0];
      if (folder && other !== folder && !MAY_USE[folder]?.includes(other))
        problems.push(`${file}: must not use ${target}`);
      for (const name of names)
        if (!modules.get(target).exports.has(name)) problems.push(`${file}: ${target} does not export ${name}`);
    }
  }
  const circle = findCircle(modules);
  if (circle) problems.push(`circle: ${circle.join(" -> ")}`);
  return problems;
}

const sources = Object.fromEntries(sourceFiles().map((file) => [file, fs.readFileSync(path.join(SRC, file), "utf8")]));
assert.ok(Object.keys(sources).length > 70, "src/ was read");
assert.deepEqual(problemsOf(sources), []);

// The check itself notices each kind of mistake.
const notices = (files, expected) => {
  const problems = problemsOf(files);
  assert.ok(
    problems.some((problem) => problem.includes(expected)),
    `${expected} in ${JSON.stringify(problems)}`,
  );
};
notices({ "rules/a.js": 'import { b } from "../ui/b.js";', "ui/b.js": "export const b = 1;" }, "must not use ui/b.js");
notices({ "core/a.js": 'import { b } from "./b.js";', "core/b.js": "const b = 1;" }, "does not export b");
notices({ "core/a.js": 'import "./gone.js";' }, "does not exist");
notices(
  { "core/a.js": 'import "./b.js";', "core/b.js": 'import "./a.js";' },
  "circle: core/a.js -> core/b.js -> core/a.js",
);
notices({ "core/a.js": "export let a = 1;" }, "exports the variable a");
notices({ "core/a.js": "\n".repeat(MAX_LINES) }, `${MAX_LINES + 1} lines`);
notices({ "extra/a.js": "" }, "has no rule");
notices({ "core/a.js": "const a = 1;\nfunction b() {}" }, "core/a.js:2 needs a blank line");
notices({ "core/a.js": 'import "./c.js";\nimport "./b.js";', "core/b.js": "", "core/c.js": "" }, "not in the order");

console.log(`architecture test passed: ${Object.keys(sources).length} modules, one direction, no circles`);
