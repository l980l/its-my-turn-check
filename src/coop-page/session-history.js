// The last moments of a run, kept so that a fallen player can watch how it happened.
export function createHistory(engine) {
  let frames = [];
  let deaths = [null, null];
  function remember(label, actor = null) {
    if (!engine.snapshot) return;
    const game = engine.snapshot();
    // Replays retain board state and paths, not transient particles/timers.
    game.world.particles = [];
    game.world.effects = [];
    if (!game.world.trail?.length && frames.length)
      game.world.trail = structuredClone(frames.at(-1).game.world.trail || []);
    frames.push({ label, actor, game });
    if (frames.length > 11) frames.shift(); // ten resolved actions plus their preceding scene
    engine.players().forEach((p, i) => {
      if (!p.alive && !deaths[i])
        deaths[i] = {
          reason: p.deathReason || "적에게 잡혔습니다",
          wave: game.world.wave,
          frames: structuredClone(frames),
        };
      else if (p.alive && deaths[i]) deaths[i] = null; // revived: a later death records a fresh replay
    });
  }
  return {
    remember,
    deaths: () => deaths,
    reset(savedDeaths = [null, null]) {
      frames = [];
      deaths = structuredClone(savedDeaths);
    },
  };
}
