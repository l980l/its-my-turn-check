// What the switches on the start screen ask for; the next run reads them.
export const runOptions = {
  devUnlocked: sessionStorage.getItem("its-my-turn-dev-unlocked") === "1",
  // PRE mode draws the pieces with the first version's letters.
  legacyPieces: false,
};
