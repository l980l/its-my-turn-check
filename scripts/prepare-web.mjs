import { access, cp, mkdir, readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
const dist = join(root, "dist");
const ITEMS = [
  "index.html",
  "coop.html",
  "style.css",
  "styles",
  "fonts.css",
  "coop.css",
  "ui-scale.js",
  "i18n.js",
  "src",
  "assets",
];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const item of ITEMS) await cp(join(root, item), join(dist, item), { recursive: true });

// A file that a page or a module needs but the list above misses would be missing only in the app.
const REFERENCE = /(?:(?:src|href)="|"\.\/)([\w./-]+\.(?:js|css|html|webp|woff2))[?"]/g;
for (const page of ["index.html", "coop.html"])
  for (const [, file] of (await readFile(join(root, page), "utf8")).matchAll(REFERENCE))
    await access(join(dist, file)).catch(() => {
      throw new Error(`Web bundle is missing ${file} (used by ${page})`);
    });
console.log(`Prepared offline web bundle in dist/: ${(await readdir(dist)).join(", ")}`);
