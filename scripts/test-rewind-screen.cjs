const assert = require("node:assert/strict");
const { createGameHarness } = require("./game-harness.cjs");

// The death replay draws its own header over the top of the screen, so the
// live HUD and the beat meter step aside (#app gets "rewinding") until the
// result screen opens or a new run starts.
const h = createGameHarness();
const { game } = h;
const app = h.elements.get("#app");
const canvas = h.elements.get("#game") || h.elements.get("canvas");
const g = canvas.getContext("2d");
// The board starts below the XP bar (bottom 85px) plus a 6px gap; the replay takes the whole screen.
game.ui.xpProgress.getBoundingClientRect = () => ({ left: 0, top: 80, width: 300, height: 5 });
const boardTop = () => canvas.style["--board-top"];

let S = h.reset({ phase: "player" });
assert.equal(boardTop(), "91px", "the board starts below the HUD");
game.rememberRewind("YOUR MOVE");
game.rememberRewind("ENEMY TURN");
S.phase = "dead";
game.beginDeathRewind();
assert.equal(S.phase, "rewind");
assert.equal(app.classList.contains("rewinding"), true, "the HUD hides during the replay");
assert.equal(boardTop(), "0px", "the replay board uses the whole screen");
assert.equal(game.ui.rewindControls.classList.contains("hidden"), false, "the replay controls show");

// Header: beat counter, the snapshot label and a two-item legend, none smaller than 12px.
g.texts.length = 0;
game.drawRewind();
const drawn = g.texts.map((t) => t.text);
assert.ok(drawn.includes("REWIND"), "replay tag: " + drawn.join(" | "));
assert.ok(!drawn.some((t) => /\d+ \/ \d+/.test(t)), "the beat count lives in the dock, not the header");
assert.ok(drawn.includes("ENEMY TURN"), "snapshot label");
assert.ok(drawn.includes("내 이동") && drawn.includes("적 이동"), "legend names both trails");
for (const t of g.texts) assert.ok(parseFloat(/(\d+)px/.exec(t.font)[1]) >= 12, t.text + " is drawn at " + t.font);

// Dock: one diamond per beat, the last marks the checkmate, the current one is checked.
const dots = () => game.ui.rewindDots.children;
const checked = () => dots().findIndex((d) => d.attributes["aria-checked"] === "true");
assert.equal(dots().length, 2, "one beat marker per snapshot");
assert.equal(checked(), 1, "the replay opens on the checkmate");
assert.ok(dots()[1].className.includes("fatal") && !dots()[0].className.includes("fatal"), "only the last beat is the checkmate");
assert.equal(game.ui.rewindLabel.textContent, "장면 2 / 2");
assert.equal(game.ui.rewindNext.disabled, true);
dots()[0].handlers.click();
assert.equal(S.rewind.index, 0, "clicking a marker jumps to that beat");
assert.equal(checked(), 0);
assert.equal(game.ui.rewindPrev.disabled, true);
assert.equal(game.ui.rewindLabel.textContent, "장면 1 / 2");
// ← / → step the replay, and only while it is open.
const key = (k) => { let prevented = false; h.context.document.handlers.keydown.forEach((f) => f({ key: k, preventDefault: () => (prevented = true) })); return prevented; };
assert.equal(key("ArrowRight"), true);
assert.equal(S.rewind.index, 1, "→ steps forward");
key("ArrowRight");
assert.equal(S.rewind.index, 1, "→ stops at the checkmate");
key("ArrowLeft");
assert.equal(S.rewind.index, 0, "← steps back");

game.over();
assert.equal(app.classList.contains("rewinding"), false, "the HUD returns on the result screen");
assert.equal(boardTop(), "91px", "the board steps below the HUD again");
assert.equal(key("ArrowRight"), false, "arrow keys are left alone outside the replay");

game.rememberRewind("YOUR MOVE");
S.phase = "dead";
game.beginDeathRewind();
assert.equal(boardTop(), "0px");
h.reset({ phase: "player" });
assert.equal(app.classList.contains("rewinding"), false, "a new run brings the HUD back");
assert.equal(boardTop(), "91px", "and the board below it");

// On the checkmate beat the killer stands on the player's square. It is drawn over the player,
// as at the moment of capture; the player's piece used to hide it (11-23 UI review P2).
S = h.reset({ phase: "player" });
Object.assign(S, { items: [], terrain: [], emberHazards: [], grace: 0 });
S.player.x = S.player.y = 0;
S.enemies = [{ x: 1, y: -2, type: "knight", face: { x: 0, y: 1 }, hp: 1, maxHp: 1 }];
game.enemyBeat();
assert.equal(S.phase, "captured", "the knight takes the pawn");
game.rememberRewind("CHECKMATE · " + S.deathReason);
S.phase = "dead";
game.beginDeathRewind();
const pieces = () => { g.texts.length = 0; game.drawRewind(); return g.texts.filter((t) => t.text === "♟" || t.text === "♞"); };
let drawnPieces = pieces();
assert.deepEqual(drawnPieces.map((t) => t.text), ["♟", "♞"], "checkmate: the killer is drawn over the player");
assert.ok(drawnPieces[0].x === drawnPieces[1].x && drawnPieces[0].y === drawnPieces[1].y, "both on the player's square");
dots()[0].handlers.click();
assert.deepEqual(pieces().map((t) => t.text), ["♞", "♟"], "other beats keep the player on top");

// A hidden HUD (the co-op replay) or a view too short for a band leaves the board the whole screen.
game.ui.xpProgress.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 });
h.reset({ phase: "player" });
assert.equal(boardTop(), "0px", "a hidden HUD gives the board the whole screen");
game.ui.xpProgress.getBoundingClientRect = () => ({ left: 0, top: 80, width: 300, height: 5 });
app.getBoundingClientRect = () => ({ left: 0, top: 0, width: 374, height: 200 });
h.reset({ phase: "player" });
assert.equal(boardTop(), "0px", "a view too short for a band keeps the HUD over the board");
console.log("rewind screen tests passed: HUD hidden during the replay, killer drawn over the player on the checkmate beat, header text ≥12px with a two-item legend, beat markers and ←/→ in the dock, HUD back after the result or a new run, board below the HUD except during the replay, with a hidden HUD or on a very short view");
