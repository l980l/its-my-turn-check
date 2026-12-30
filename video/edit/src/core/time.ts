// The game's BGM plays one note every 190 ms and repeats after 16. Every cut sits on that grid.
export const FPS = 60,
  W = 1920,
  H = 1080;
export const NOTE = 0.19,
  BEAT = 4,
  BAR = 16;
/** Frame of a note, counted from the start of the film so rounding never adds up. */
export const at = (note: number) => Math.round(note * NOTE * FPS);
export const secondsToBeats = (s: number) => s / (NOTE * BEAT);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
