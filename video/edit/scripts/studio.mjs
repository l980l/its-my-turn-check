import { spawn } from "node:child_process";
import path from "node:path";
import { DIR, EDIT, LANG } from "./lib.mjs";
// 8000, 8010 and 9225 belong to other tools in this repository.
spawn(
  path.join(EDIT, "node_modules/.bin/remotion"),
  [
    "studio",
    "src/index.ts",
    `--public-dir=${DIR}`,
    "--port=3123",
    `--props=${JSON.stringify({ lang: LANG })}`,
    ...process.argv.slice(2),
  ],
  { cwd: EDIT, stdio: "inherit" },
).on("exit", (code) => process.exit(code ?? 0));
