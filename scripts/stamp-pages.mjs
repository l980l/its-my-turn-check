// Writes the file list of each page: node scripts/stamp-pages.mjs, or with --check to only compare.
//
// GitHub Pages lets browsers keep a file for ten minutes, so after a release a page could mix old and new
// modules. Every file is therefore asked for with a hash of its content (?v=...): the import map does it for
// the modules, and modulepreload lets the browser fetch them all at once instead of following import by import.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAGES = { "index.html": "src/main.js", "coop.html": "src/coop-page/main.js" };
const IMPORT = /^import (?:[^"]* from )?"([^"]+)";/gm;
const BLOCK = /( *)<!-- modules:start[^>]*-->[\s\S]*?<!-- modules:end -->/;
const ASSET = /((?:src|href)=")((?:styles\/)?[\w-]+\.(?:js|css))\?v=[^"]*"/g;

const read = (file) => readFile(path.join(ROOT, file), "utf8");
const versioned = async (file) =>
  `${file}?v=${createHash("sha256")
    .update(await read(file))
    .digest("hex")
    .slice(0, 8)}`;

// The entry and everything it imports, nearest first.
export async function modulesOf(entry) {
  const files = new Set([entry]);
  for (const file of files)
    for (const [, target] of (await read(file)).matchAll(IMPORT))
      files.add(path.posix.join(path.posix.dirname(file), target));
  return [...files];
}

async function moduleBlock(entry, indent) {
  const files = await modulesOf(entry);
  const urls = await Promise.all(files.map(versioned));
  const imports = Object.fromEntries(files.map((file, i) => [`./${file}`, `./${urls[i]}`]));
  return [
    "<!-- modules:start (written by scripts/stamp-pages.mjs) -->",
    '<script type="importmap">',
    ...JSON.stringify({ imports }, null, 2)
      .split("\n")
      .map((line) => `  ${line}`),
    "</script>",
    ...urls
      .filter((url) => url.startsWith("src/"))
      .map((url) => `<link rel="modulepreload" fetchpriority="low" href="${url}" />`),
    `<script type="module" src="${urls[0]}"></script>`,
    "<!-- modules:end -->",
  ]
    .map((line) => indent + line)
    .join("\n");
}

export async function stampPage(page, html) {
  const [, indent] = html.match(BLOCK) || [];
  if (indent === undefined) throw new Error(`${page} has no modules:start ... modules:end block`);
  const block = await moduleBlock(PAGES[page], indent);
  const urls = new Map();
  for (const [, , file] of html.matchAll(ASSET)) urls.set(file, await versioned(file));
  return html.replace(BLOCK, () => block).replace(ASSET, (_, before, file) => `${before}${urls.get(file)}"`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const checkOnly = process.argv.includes("--check");
  for (const page of Object.keys(PAGES)) {
    const html = await read(page);
    const stamped = await stampPage(page, html);
    if (stamped === html) console.log(`${page} is current`);
    else if (checkOnly) {
      console.error(`${page} is out of date: run npm run stamp`);
      process.exitCode = 1;
    } else {
      await writeFile(path.join(ROOT, page), stamped);
      console.log(`${page} updated`);
    }
  }
}
