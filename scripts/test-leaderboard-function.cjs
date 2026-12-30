"use strict";
// Runs the real Edge Function source against an in-memory database: one ticket saves one
// score even when submissions race, a failed save frees the ticket, and new runs are capped.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");

const source = fs.readFileSync(path.join(__dirname, "../supabase/functions/leaderboard/index.ts"), "utf8");
assert.match(source, /supabase-js@\d+\.\d+\.\d+"/, "the database library is pinned to one version");

const db = { game_runs: [], leaderboard: [], coop_leaderboard: [] };
let failInserts = false;
let handler;
// Just the query steps the function uses. Every query resolves on a later tick, so requests interleave.
function createClient() {
  return {
    from(table) {
      const filters = [];
      let op = "select";
      let values;
      let options = {};
      let single = false;
      const run = () => {
        if (op === "insert") {
          if (failInserts && table !== "game_runs") return { data: null, error: { message: "insert failed" } };
          const row = {
            id: `run-${db[table].length + 1}`,
            claimed_at: null,
            expires_at: new Date(Date.now() + 86400000).toISOString(),
            ...values,
          };
          db[table].push(row);
          return { data: single ? { ...row } : [{ ...row }], error: null };
        }
        const rows = db[table].filter((row) => filters.every((test) => test(row)));
        if (op === "update") rows.forEach((row) => Object.assign(row, values));
        if (options.head) return { data: null, count: rows.length, error: null };
        const found = rows.map((row) => ({ ...row }));
        return { data: single ? found[0] || null : found, error: null };
      };
      const query = {
        insert(v) {
          op = "insert";
          values = v;
          return query;
        },
        update(v) {
          op = "update";
          values = v;
          return query;
        },
        select(_, o = {}) {
          options = o;
          return query;
        },
        eq(k, v) {
          filters.push((row) => row[k] === v);
          return query;
        },
        is(k, v) {
          filters.push((row) => (row[k] ?? null) === v);
          return query;
        },
        gte(k, v) {
          filters.push((row) => row[k] >= v);
          return query;
        },
        single() {
          single = true;
          return query;
        },
        maybeSingle() {
          single = true;
          return query;
        },
        then(resolve, reject) {
          return new Promise((r) => setImmediate(() => r(run()))).then(resolve, reject);
        },
      };
      return query;
    },
  };
}
const Deno = {
  env: { get: (name) => (name === "RUN_TOKEN_SECRET" ? "test-secret" : "x") },
  serve: (fn) => {
    handler = fn;
  },
};
new Function("createClient", "Deno", stripTypeScriptTypes(source.replace(/^import .*$/m, "")))(createClient, Deno);

const post = async (body, origin = "https://l980l.github.io") => {
  const response = await handler(
    new Request("https://x/", { method: "POST", headers: { origin }, body: JSON.stringify(body) }),
  );
  return { status: response.status, ...(await response.json()) };
};
const submit = (ticket, extra = {}) =>
  post({
    action: "submit",
    runId: ticket.runId,
    runToken: ticket.runToken,
    score: 1200,
    name: "tester",
    message: "",
    piece: "queen",
    ...extra,
  });

(async () => {
  assert.equal((await post({ action: "start" }, "https://example.com")).status, 403, "other sites are refused");

  let ticket = await post({ action: "start" });
  assert.equal(ticket.status, 200);
  const raced = await Promise.all(Array.from({ length: 5 }, () => submit(ticket)));
  assert.deepEqual(
    raced.map((r) => r.status).sort(),
    [200, 403, 403, 403, 403],
    "five submissions at once save one score",
  );
  assert.equal(db.leaderboard.length, 1);
  assert.equal(db.game_runs[0].submitted_score, 1200);
  assert.equal((await submit(ticket)).status, 403, "a used ticket stays used");

  ticket = await post({ action: "start" });
  assert.equal((await submit(ticket, { runToken: `${ticket.runToken}x` })).status, 403, "a forged token is refused");
  assert.equal(
    (await submit(ticket, { score: 900000 })).status,
    422,
    "a score too high for the time played is refused",
  );
  failInserts = true;
  assert.equal((await submit(ticket)).status, 500);
  failInserts = false;
  assert.equal((await submit(ticket)).status, 200, "a failed save can be retried with the same ticket");

  ticket = await post({ action: "start", mode: "coop" });
  assert.equal(
    (await submit(ticket, { names: ["a", "b"], wave: 9, pieces: ["queen", "rook"] })).status,
    200,
    "co-op scores still save",
  );
  assert.equal(db.coop_leaderboard.length, 1);

  let last;
  for (let i = db.game_runs.length; i < 120; i++) last = await post({ action: "start" });
  assert.equal(last.status, 200, "the 120th run in a minute still starts");
  assert.equal((await post({ action: "start" })).status, 429, "the next one has to wait");
  assert.equal((await submit(last)).status, 200, "a run that already started can still be ranked");
  db.game_runs.forEach((row) => {
    row.created_at = new Date(Date.now() - 61000).toISOString();
  });
  assert.equal((await post({ action: "start" })).status, 200, "a minute later runs start again");
  console.log(
    "leaderboard function tests passed: one score per ticket, retry after a failed save, forged and impossible scores, run cap",
  );
})();
