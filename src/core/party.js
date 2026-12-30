// The co-op session of this board, or null in a solo run. `executing` is true while the session itself
// plays a turn.
export const party = { session: null, executing: false };

// In co-op a player's input is a command for the session, which orders both players' turns and then plays
// it here. Returns true when the command went there instead of being carried out now.
export function forwardToSession(command) {
  if (!party.session || party.executing) return false;
  party.session.request(command);
  return true;
}
