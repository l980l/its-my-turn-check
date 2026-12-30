"use strict";

// The co-op balance simulator (npm run balance:coop) plays through risk contracts. Since
// v0.21.23 a contract is a team vote that waits for every survivor; when only the acting
// player answered, every run stopped at the first contract (wave 20) and was counted as
// reaching the wave cap. Contracts come every 20 waves, so a run to wave 45 answers two.
process.env.WAVE_CAP = "45";
const assert = require("node:assert/strict");
const { coop } = require("./simulate-coop-balance.cjs");

const row = coop(20261026);
assert.ok(row.contracts >= 1, `the run answers a risk contract (wave ${row.teamDeath}, ${row.contracts} contracts)`);
assert.ok(
  row.capped ? row.teamDeath >= 45 : row.teamDeath < 45,
  `a capped run reached the cap (wave ${row.teamDeath})`,
);
console.log(
  `co-op balance sim test passed: wave ${row.teamDeath}${row.capped ? " (cap)" : ""}, ${row.contracts} risk contracts answered by every survivor`,
);
