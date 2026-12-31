// Local-only camera preference: never part of the authoritative room state.
export function createCamera(view) {
  let focus = view;
  let manual = null;
  let selecting = false;
  // Your own piece while you choose, then whoever is moving.
  function automaticFocus(flow, players) {
    if (selecting) return view;
    if (flow.actor != null && players[flow.actor]?.alive) return flow.actor;
    if (flow.phase === "planning") return flow.eligible.find((i) => players[i]?.alive) ?? view;
    return players[focus]?.alive ? focus : players.findIndex((p) => p.alive);
  }
  return {
    update(flow, players) {
      const canSelect = flow.phase === "planning" && flow.eligible.includes(view) && players[view]?.alive;
      if (canSelect && !selecting) manual = null;
      selecting = Boolean(canSelect);
      if (manual != null && !players[manual]?.alive) manual = null;
      focus = manual ?? automaticFocus(flow, players);
      if (focus < 0) focus = view;
      return { focus, selecting, canToggle: Boolean(players[view]?.alive && players[1 - view]?.alive) };
    },
    toggle(players) {
      if (!players[view]?.alive || !players[1 - view]?.alive) return false;
      manual = focus === view ? 1 - view : view;
      focus = manual;
      return true;
    },
    reset() {
      focus = view;
      manual = null;
      selecting = false;
    },
  };
}
