import {cp, mkdir, readFile, readdir, rm} from "node:fs/promises";
import {join} from "node:path";

const root = process.cwd();
const dist = join(root, "dist");

await rm(dist, {recursive: true, force: true});
await mkdir(dist, {recursive: true});
for (const file of ["index.html", "style.css", "fonts.css", "ui-scale.js", "i18n.js", "traits.js", "enemy-traits.js", "enemy-trait-icons.js", "piece-art.js", "game.js", "coop-runtime.js", "coop-session.js", "coop.html", "coop.js", "coop.css"]) {
  await cp(join(root, file), join(dist, file));
}
await cp(join(root, "assets"), join(dist, "assets"), {recursive: true});

const required = ["index.html", "style.css", "fonts.css", "ui-scale.js", "i18n.js", "traits.js", "enemy-traits.js", "enemy-trait-icons.js", "piece-art.js", "game.js", "coop-runtime.js", "coop-session.js", "coop.html", "coop.js", "coop.css", "assets"];
const present = new Set(await readdir(dist));
for (const item of required) {
  if (!present.has(item)) throw new Error(`Android web build missing: ${item}`);
}
// A script or stylesheet added to a page but not to the list above would be missing only in the app.
for (const page of ["index.html", "coop.html"]) {
  for (const [, file] of (await readFile(join(root, page), "utf8")).matchAll(/(?:src|href)="([\w-]+\.(?:js|css|html))[?"]/g)) {
    if (!present.has(file)) throw new Error(`Android web build missing: ${file} (used by ${page})`);
  }
}
console.log("Prepared offline web bundle in dist/");
