// What the mouse or a held finger points at.
export const pointer = {
  point: null,
  // The tip was opened by holding a finger down.
  touchTip: false,
  // Held trait slot under the mouse, if any.
  heldSlot: null,
};

export function clearTouchTip() {
  if (pointer.touchTip) pointer.point = null;
  pointer.touchTip = false;
}
