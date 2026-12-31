// Runs every scripts/test-*.cjs a few at a time: node scripts/run-tests.mjs, or with --browser the test-*-browser.mjs
// ones, which open Chrome and take longer. Browser tests get their own server, which stops with this script.
import { execFile, spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const inBrowser = process.argv.includes("--browser");
const pattern = inBrowser ? /^test-.*-browser\.mjs$/ : /^test-.*\.cjs$/;
const queue = readdirSync(HERE).filter((file) => pattern.test(file));
const total = queue.length;
const failed = [];

const PORT = 8019;
const server = inBrowser
  ? spawn(process.execPath, [path.join(HERE, "serve-static.mjs"), String(PORT), path.join(HERE, "..")])
  : null;
const args = server ? [`http://localhost:${PORT}`] : [];
if (server) await new Promise((resolve) => server.stdout.once("data", resolve));

const run = (file) =>
  new Promise((resolve) => {
    execFile(process.execPath, [path.join(HERE, file), ...args], { maxBuffer: 2 ** 26 }, (error, stdout, stderr) => {
      console.log(`${error ? "FAIL" : "ok  "} ${file}`);
      if (error) failed.push(`${file}\n${stdout.slice(-1500)}${stderr.slice(-3000)}`);
      resolve();
    });
  });
async function worker() {
  while (queue.length) await run(queue.shift());
}

// A test can open three game pages at once, so a small machine runs fewer of them side by side.
const workers = inBrowser
  ? Math.max(1, Math.min(3, Math.floor(availableParallelism() / 2)))
  : Math.max(1, Math.min(6, availableParallelism() - 2));
await Promise.all(Array.from({ length: workers }, worker));
server?.kill();
for (const report of failed) console.error(`\n${report}`);
console.log(`${total - failed.length}/${total} passed`);
process.exitCode = failed.length || !total ? 1 : 0;
