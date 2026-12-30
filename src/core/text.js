// The page loads i18n.js before it paints, so it stays a plain script. This module is the one door to it.
import "../../i18n.js";

export const I18n = globalThis.I18n;
export const T = I18n.T;
// "1 turn", "2 turns" for the English side of T.
export const units = (n, unit) => `${n.toLocaleString()} ${unit}${n === 1 ? "" : "s"}`;
